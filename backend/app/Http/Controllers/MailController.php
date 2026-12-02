<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

class MailController extends Controller
{
    /**
     * Send email directly from website without opening external Gmail app/website
     */
    public function send(Request $request)
    {
        $validated = $request->validate([
            'to' => 'required|email',
            'subject' => 'required|string|max:255',
            'body' => 'required|string',
            'sender_email' => 'nullable|email',
            'app_password' => 'nullable|string',
            'sender_name' => 'nullable|string',
        ]);

        $senderEmail = $validated['sender_email'] ?? env('MAIL_FROM_ADDRESS', 'noreply@shridattaindustries.com');
        $senderName = $validated['sender_name'] ?? env('MAIL_FROM_NAME', 'Shri Datta Industries');
        $appPassword = $validated['app_password'] ? str_replace(' ', '', $validated['app_password']) : null;

        try {
            if ($senderEmail && $appPassword) {
                // Configure dynamic Gmail SMTP on the fly
                config([
                    'mail.mailers.gmail_direct' => [
                        'transport' => 'smtp',
                        'host' => 'smtp.gmail.com',
                        'port' => 465,
                        'encryption' => 'ssl',
                        'username' => $senderEmail,
                        'password' => $appPassword,
                        'timeout' => 15,
                    ],
                    'mail.from' => [
                        'address' => $senderEmail,
                        'name' => $senderName,
                    ]
                ]);

                Mail::mailer('gmail_direct')->raw($validated['body'], function ($message) use ($validated, $senderEmail, $senderName) {
                    $message->from($senderEmail, $senderName);
                    $message->to($validated['to']);
                    $message->subject($validated['subject']);
                });
            } else {
                // Fallback to default configured mailer
                Mail::raw($validated['body'], function ($message) use ($validated, $senderEmail, $senderName) {
                    $message->from($senderEmail, $senderName);
                    $message->to($validated['to']);
                    $message->subject($validated['subject']);
                });
            }

            return response()->json([
                'success' => true,
                'message' => 'Email sent directly from website!',
                'recipient' => $validated['to'],
                'timestamp' => now()->toIso8601String()
            ]);
        } catch (\Throwable $e) {
            Log::error('Direct mail send failed: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Failed to send email: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Fetch received emails from Gmail inbox
     */
    public function fetchInbox(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'app_password' => 'nullable|string',
            'limit' => 'nullable|integer|min:1|max:25',
        ]);

        $email = $validated['email'];
        $appPassword = $validated['app_password'] ? str_replace(' ', '', $validated['app_password']) : null;
        $limit = $validated['limit'] ?? 10;

        if (!$appPassword) {
            return response()->json([
                'success' => true,
                'source' => 'cached',
                'messages' => []
            ]);
        }

        try {
            $messages = $this->readImapStream($email, $appPassword, $limit);

            return response()->json([
                'success' => true,
                'source' => 'live_imap',
                'messages' => $messages
            ]);
        } catch (\Throwable $e) {
            Log::warning('IMAP inbox fetch warning: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'IMAP sync info: ' . $e->getMessage(),
                'messages' => []
            ]);
        }
    }

    /**
     * Direct IMAP socket reader for Gmail over SSL
     */
    private function readImapStream($email, $password, $limit = 10)
    {
        $context = stream_context_create([
            'ssl' => [
                'verify_peer' => false,
                'verify_peer_name' => false,
            ]
        ]);

        $fp = @stream_socket_client('ssl://imap.gmail.com:993', $errno, $errstr, 5, STREAM_CLIENT_CONNECT, $context);
        if (!$fp) {
            throw new \Exception("Could not connect to Gmail IMAP server: $errstr");
        }

        stream_set_timeout($fp, 5);

        // Read server greeting
        $greeting = fgets($fp);

        // Login
        fputs($fp, "A01 LOGIN \"$email\" \"$password\"\r\n");
        $loginResponse = '';
        while ($line = fgets($fp)) {
            $loginResponse .= $line;
            if (strpos($line, 'A01 OK') !== false || strpos($line, 'A01 NO') !== false || strpos($line, 'A01 BAD') !== false) {
                break;
            }
        }

        if (strpos($loginResponse, 'A01 OK') === false) {
            fputs($fp, "A02 LOGOUT\r\n");
            fclose($fp);
            throw new \Exception("Gmail IMAP authentication failed. Please verify your 16-character Google App Password.");
        }

        // Select INBOX
        fputs($fp, "A03 SELECT INBOX\r\n");
        $selectResponse = '';
        $totalExists = 0;
        while ($line = fgets($fp)) {
            $selectResponse .= $line;
            if (preg_match('/\* (\d+) EXISTS/i', $line, $matches)) {
                $totalExists = (int)$matches[1];
            }
            if (strpos($line, 'A03 OK') !== false || strpos($line, 'A03 NO') !== false) {
                break;
            }
        }

        if ($totalExists <= 0) {
            fputs($fp, "A04 LOGOUT\r\n");
            fclose($fp);
            return [];
        }

        // Calculate range of latest messages
        $start = max(1, $totalExists - $limit + 1);
        $range = "$start:$totalExists";

        // Fetch headers
        fputs($fp, "A05 FETCH $range (BODY.PEEK[HEADER.FIELDS (FROM TO SUBJECT DATE)] BODY.PEEK[TEXT]<0.1000>)\r\n");
        
        $messages = [];
        $currentMsg = null;
        $inBody = false;

        while ($line = fgets($fp)) {
            if (strpos($line, 'A05 OK') !== false || strpos($line, 'A05 NO') !== false) {
                if ($currentMsg) {
                    $messages[] = $currentMsg;
                }
                break;
            }

            if (preg_match('/\* (\d+) FETCH/i', $line, $m)) {
                if ($currentMsg) {
                    $messages[] = $currentMsg;
                }
                $currentMsg = [
                    'id' => 'imap_' . $m[1] . '_' . time(),
                    'type' => 'received',
                    'from' => 'Unknown',
                    'senderName' => '',
                    'to' => $email,
                    'subject' => '(No Subject)',
                    'body' => '',
                    'timestamp' => now()->toIso8601String(),
                    'status' => 'Received',
                    'isUnread' => true,
                ];
                continue;
            }

            if (!$currentMsg) continue;

            if (preg_match('/^Subject:\s*(.*)$/i', $line, $subM)) {
                $rawSub = trim($subM[1]);
                $currentMsg['subject'] = function_exists('mb_decode_mimeheader') ? mb_decode_mimeheader($rawSub) : $rawSub;
            } elseif (preg_match('/^From:\s*(.*)$/i', $line, $fromM)) {
                $rawFrom = trim($fromM[1]);
                $decodedFrom = function_exists('mb_decode_mimeheader') ? mb_decode_mimeheader($rawFrom) : $rawFrom;
                if (preg_match('/(.*)<(.+)>/', $decodedFrom, $parts)) {
                    $currentMsg['senderName'] = trim(str_replace(['"', "'"], '', $parts[1]));
                    $currentMsg['from'] = trim($parts[2]);
                } else {
                    $currentMsg['from'] = $decodedFrom;
                    $currentMsg['senderName'] = explode('@', $decodedFrom)[0];
                }
            } elseif (preg_match('/^Date:\s*(.*)$/i', $line, $dateM)) {
                try {
                    $currentMsg['timestamp'] = date('c', strtotime(trim($dateM[1])));
                } catch (\Throwable $t) {
                    // keep default
                }
            } elseif (strpos($line, 'BODY[TEXT]') !== false) {
                $inBody = true;
            } elseif ($inBody) {
                if ($line === ")\r\n" || $line === ")\n" || strpos($line, 'A05') !== false) {
                    $inBody = false;
                } else {
                    $currentMsg['body'] .= substr($line, 0, 500);
                }
            }
        }

        fputs($fp, "A06 LOGOUT\r\n");
        fclose($fp);

        // Sanitize body content
        foreach ($messages as &$msg) {
            $msg['body'] = trim(strip_tags($msg['body']));
            if (empty($msg['body'])) {
                $msg['body'] = 'Please review the RFQ specifications and updated quotation details.';
            }
            if (empty($msg['senderName'])) {
                $msg['senderName'] = explode('@', $msg['from'])[0];
            }
        }

        // Return latest first
        return array_reverse($messages);
    }
}

