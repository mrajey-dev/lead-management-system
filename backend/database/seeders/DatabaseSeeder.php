<?php

namespace Database\Seeders;

use App\Models\Lead;
use App\Models\Client;
use App\Models\Product;
use App\Models\Plant;
use App\Models\ClientDocument;
use App\Models\RawLead;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database with Shri Datta Industries industrial data.
     */
    public function run(): void
    {
        // 1. Seed Users (Super Admin and Plant Operations Admin)
        $superAdmin = User::updateOrCreate(
            ['username' => 'admin'],
            [
                'name' => 'Super Admin',
                'email' => 'admin@shridatta.com',
                'password' => Hash::make('admin'),
                'role' => 'super_admin',
            ]
        );

        $opsAdmin = User::updateOrCreate(
            ['username' => 'sharma_ops'],
            [
                'name' => 'Rajesh Sharma',
                'email' => 'sharma@shridatta.com',
                'password' => Hash::make('password'),
                'role' => 'admin',
            ]
        );

        $userId = $superAdmin->id;

        // Clear existing industrial sample tables safely
        \Illuminate\Support\Facades\Schema::disableForeignKeyConstraints();
        \Illuminate\Support\Facades\DB::table('client_documents')->truncate();
        Plant::truncate();
        Product::truncate();
        Client::truncate();
        Lead::truncate();
        RawLead::truncate();
        \Illuminate\Support\Facades\Schema::enableForeignKeyConstraints();

        // 2. Seed Manufacturing Plants & Facilities (universities table)
        $plants = [
            [
                'name' => 'Unit 1 - Heavy Fabrication Facility',
                'country' => 'India (Pune MIDC)',
                'city' => 'Bhosari Industrial Area, Pune, Maharashtra',
                'rank' => 'Unit 1',
                'status' => 'Active',
                'established_year' => '2004',
                'acceptance_rate' => 'ASME U-Stamp, ISO 9001',
                'international_students' => '18,500 MT/Year',
                'campus_facilities' => '100T EOT Cranes, Automated SAW Welding, 70mm Plate Rolling, Heat Treatment Bay',
                'description' => 'Flagship heavy fabrication plant specializing in large ASME Section VIII pressure vessels, column shells, and heavy steel structures.',
                'website' => 'https://shridattaindustries.com/plants/unit-1',
                'cut_off' => 'ISO 9001:2015, ASME "U" Stamp',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subMonths(6),
            ],
            [
                'name' => 'Unit 2 - Precision CNC & Machining Works',
                'country' => 'India (Sanand GIDC)',
                'city' => 'Sanand Engineering Zone, Ahmedabad, Gujarat',
                'rank' => 'Unit 2',
                'status' => 'Active',
                'established_year' => '2012',
                'acceptance_rate' => 'ISO 14001, OHSAS 18001',
                'international_students' => '12,000 MT/Year',
                'campus_facilities' => '5-Axis CNC Milling, Deep Hole Tube Sheet Drilling, Vertical Boring Machines up to 4M',
                'description' => 'High precision machining unit engineered for heavy industrial flanges, tube sheets, and machined pump components.',
                'website' => 'https://shridattaindustries.com/plants/unit-2',
                'cut_off' => 'ISO 14001, API Spec 6A',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subMonths(5),
            ],
            [
                'name' => 'Unit 3 - Heat Exchanger & Vessel Works',
                'country' => 'India (Tarapur MIDC)',
                'city' => 'Tarapur Chemical Industrial Zone, Palghar, Maharashtra',
                'rank' => 'Unit 3',
                'status' => 'Active',
                'established_year' => '2018',
                'acceptance_rate' => 'IBR Certified, ASME S-Stamp',
                'international_students' => '15,000 MT/Year',
                'campus_facilities' => 'Hydro-Testing Bay (350 Bar), Clean Room for Exotic Alloys (Inconel, Monel, Hastelloy)',
                'description' => 'Dedicated thermal equipment facility producing TEMA Class R/C heat exchangers, condensers, and reboilers.',
                'website' => 'https://shridattaindustries.com/plants/unit-3',
                'cut_off' => 'IBR Boiler Reg, ASME "S" Stamp',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subMonths(4),
            ],
            [
                'name' => 'Unit 4 - Surface Treatment & Heavy Assembly',
                'country' => 'India (Dahej SEZ)',
                'city' => 'Dahej Port Industrial Corridor, Bharuch, Gujarat',
                'rank' => 'Unit 4',
                'status' => 'Active',
                'established_year' => '2021',
                'acceptance_rate' => 'PED 2014/68/EU Compliant',
                'international_students' => '25,000 MT/Year',
                'campus_facilities' => 'Sa 2.5 Shot Blasting Chamber, Heavy Rigging Yard, Direct Barge Port Loading Facility',
                'description' => 'Heavy assembly yard directly connected to Dahej Port for oversize vessel assembly, epoxy coating, and direct sea dispatch.',
                'website' => 'https://shridattaindustries.com/plants/unit-4',
                'cut_off' => 'CE / PED Compliant, DNV-GL',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subMonths(3),
            ],
        ];

        foreach ($plants as $p) {
            Plant::create($p);
        }

        // 3. Seed Products & Equipment (courses table)
        $products = [
            [
                'name' => 'Heavy Pressure Vessel (150 Bar ASME Sec VIII)',
                'university' => 'Unit 1 - Heavy Fabrication',
                'level' => 'Pressure Vessels',
                'duration' => '10 - 12 Weeks Lead Time',
                'fee' => '₹45,00,000',
                'status' => 'Active',
                'description' => 'ASME Section VIII Div 1 certified pressure vessel in SA516 Gr 70 with 100% radiography and hydro-tested to 225 Bar.',
                'currency' => 'INR',
                'intake_months' => 'SA516 Gr 70 / SS316L',
                'application_fee' => 'Dia 3200mm x 18m Length',
                'min_gpa_percentage' => '150 Bar Design Pressure',
                'english_req' => '100% RT, UT & Hydro-tested',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(60),
            ],
            [
                'name' => 'Shell & Tube Heat Exchanger (TEMA Class R)',
                'university' => 'Unit 3 - Heat Exchangers',
                'level' => 'Heat Exchangers',
                'duration' => '8 - 10 Weeks Lead Time',
                'fee' => '₹32,50,000',
                'status' => 'Active',
                'description' => 'High-efficiency TEMA-R heat exchanger for refinery hydrocrackers with seamless SS316L tube bundle and carbon steel shell.',
                'currency' => 'INR',
                'intake_months' => 'SS316L Tubes / CS Shell',
                'application_fee' => 'Dia 1400mm x 6.5m Length',
                'min_gpa_percentage' => '75 Bar Tube / 40 Bar Shell',
                'english_req' => 'Dye Penetrant, Hydro & Helium Test',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(50),
            ],
            [
                'name' => 'Multi-Stage Reaction Column (Fractionation)',
                'university' => 'Unit 1 - Heavy Fabrication',
                'level' => 'Process Columns',
                'duration' => '14 - 16 Weeks Lead Time',
                'fee' => '₹85,00,000',
                'status' => 'Active',
                'description' => 'Chemical distillation column equipped with bubble cap trays and corrosion-resistant Inconel cladding for high-temp crude processing.',
                'currency' => 'INR',
                'intake_months' => 'Inconel 625 Clad / SA516',
                'application_fee' => 'Dia 2800mm x 32m Height',
                'min_gpa_percentage' => 'Full Vacuum to 45 Bar',
                'english_req' => 'Radiography & Ultrasonic Testing',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(40),
            ],
            [
                'name' => 'Bulk Chemical Storage Silo (500 MT Capacity)',
                'university' => 'Unit 4 - Heavy Assembly',
                'level' => 'Storage Silos',
                'duration' => '6 - 8 Weeks Lead Time',
                'fee' => '₹28,00,000',
                'status' => 'Active',
                'description' => 'Vertical conical-bottom silo designed for polymer pellet and fertilizer storage with explosion relief and epoxy anti-corrosive coating.',
                'currency' => 'INR',
                'intake_months' => 'Structural Carbon Steel IS 2062',
                'application_fee' => 'Dia 6000mm x 16m Height',
                'min_gpa_percentage' => 'Atmospheric Storage',
                'english_req' => 'Weld Visual, NDT & Load Tested',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(30),
            ],
            [
                'name' => 'Heavy CNC Machined Flanges & Nozzles (ANSI 1500#)',
                'university' => 'Unit 2 - Precision Machining',
                'level' => 'Machined Parts',
                'duration' => '3 - 4 Weeks Lead Time',
                'fee' => '₹6,50,000',
                'status' => 'Active',
                'description' => 'Precision forged and CNC turned high-pressure weld neck flanges rated for ANSI Class 1500 service with serrated gasket facing.',
                'currency' => 'INR',
                'intake_months' => 'Forged Steel A105 / F316',
                'application_fee' => 'DN 50 to DN 1200 Nominal Bore',
                'min_gpa_percentage' => 'Class 150# to 2500#',
                'english_req' => 'Magnetic Particle & CMM Inspected',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(20),
            ],
            [
                'name' => 'Cryogenic Liquid Storage Vessel (Double Wall)',
                'university' => 'Unit 3 - Heat Exchangers',
                'level' => 'Cryogenic Tanks',
                'duration' => '12 - 14 Weeks Lead Time',
                'fee' => '₹58,00,000',
                'status' => 'Active',
                'description' => 'Vacuum-insulated cryogenic vessel for liquid nitrogen and oxygen storage with SS304 inner vessel and carbon steel outer jacket.',
                'currency' => 'INR',
                'intake_months' => 'Inner SS304 / Outer Carbon Steel',
                'application_fee' => '50,000 Liters Gross Volume',
                'min_gpa_percentage' => '-196°C to +50°C Design Temp',
                'english_req' => 'Mass Spectrometer Helium Leak Test',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(15),
            ],
        ];

        foreach ($products as $pr) {
            Product::create($pr);
        }

        // 4. Seed Registered Clients & Commercial Accounts (clients table)
        $clients = [
            [
                'name' => 'Bharat Petroleum Corporation Ltd',
                'email' => 'procurement@bpcl.in',
                'phone' => '+91 22 2271 3000',
                'program' => 'S. K. Verma (Chief General Manager)',
                'status' => 'Active',
                'dob' => '1976-04-12',
                'passport_number' => '27AAACB2902M1ZT', // GSTIN
                'address' => 'BPCL Refinery Complex, Mahul, Chembur, Mumbai, Maharashtra 400074',
                'highest_qualification' => 'Petrochemical & Refineries',
                'passing_year' => '₹50 Cr - ₹100 Cr',
                'grades_percentage' => '30% Advance, 70% against LC / Dispatch',
                'english_proficiency' => 'Ex-Works Pune / CIF Mumbai Port',
                'parents_occupation' => 'CRISIL AAA, Navratna PSU',
                'family_annual_income' => '₹8,50,00,000',
                'finance_source' => 'Direct Corporate Purchase',
                'preferred_country' => 'Unit 1 - Heavy Fabrication',
                'preferred_college' => 'Mahul Refinery Site Gate #4',
                'preferred_course' => 'Heavy Pressure Vessel (150 Bar ASME)',
                'enrolled_date' => Carbon::now()->subDays(45)->format('Y-m-d'),
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(45),
            ],
            [
                'name' => 'Larsen & Toubro Heavy Engineering',
                'email' => 'heavyeng@larsentoubro.com',
                'phone' => '+91 261 280 5000',
                'program' => 'Anil Deshmukh (Procurement VP)',
                'status' => 'Active',
                'dob' => '1980-08-20',
                'passport_number' => '24AAACL0140P1ZH', // GSTIN
                'address' => 'L&T Manufacturing Complex, Hazira Port Road, Surat, Gujarat 394510',
                'highest_qualification' => 'Heavy Engineering & EPC',
                'passing_year' => '₹100 Cr+',
                'grades_percentage' => '15% Advance, 85% on Hydro-test clearance',
                'english_proficiency' => 'FOB Hazira Port',
                'parents_occupation' => 'ICRA AAA, Tier 1 EPC Conglomerate',
                'family_annual_income' => '₹14,00,00,000',
                'finance_source' => 'Bank Guarantee / LC',
                'preferred_country' => 'Unit 2 - Precision Machining',
                'preferred_college' => 'Hazira Module Fabrication Yard',
                'preferred_course' => 'Heavy CNC Machined Flanges & Nozzles',
                'enrolled_date' => Carbon::now()->subDays(30)->format('Y-m-d'),
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(30),
            ],
            [
                'name' => 'Reliance Industries Limited',
                'email' => 'purchase.jamnagar@ril.com',
                'phone' => '+91 288 401 2000',
                'program' => 'Vikram Singhania (Head of SCM)',
                'status' => 'Active',
                'dob' => '1982-11-15',
                'passport_number' => '24AAACR5055K1ZX', // GSTIN
                'address' => 'Jamnagar Refinery & Petrochemical Complex, Moti Khavdi, Jamnagar, Gujarat',
                'highest_qualification' => 'Chemical & Fertilizers',
                'passing_year' => '₹200 Cr+',
                'grades_percentage' => '100% against 60-day Letter of Credit',
                'english_proficiency' => 'Ex-Works Dahej / Jamnagar Site',
                'parents_occupation' => 'Fortune 500 Global Entity',
                'family_annual_income' => '₹22,00,00,000',
                'finance_source' => 'Direct Purchase',
                'preferred_country' => 'Unit 1 - Heavy Fabrication',
                'preferred_college' => 'J3 Refinery Project Site',
                'preferred_course' => 'Multi-Stage Reaction Column (Fractionation)',
                'enrolled_date' => Carbon::now()->subDays(20)->format('Y-m-d'),
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(20),
            ],
            [
                'name' => 'Thermax Limited (Boiler Division)',
                'email' => 'vendor.desk@thermaxglobal.com',
                'phone' => '+91 20 6605 1200',
                'program' => 'Mahesh Kulkarni (Materials Head)',
                'status' => 'Active',
                'dob' => '1985-02-18',
                'passport_number' => '27AAACT1497F1Z8', // GSTIN
                'address' => 'D-13 MIDC Industrial Area, Chinchwad, Pune, Maharashtra 411019',
                'highest_qualification' => 'Power & Energy',
                'passing_year' => '₹25 Cr - ₹50 Cr',
                'grades_percentage' => '20% Advance, 80% against Proforma Invoice',
                'english_proficiency' => 'Ex-Works Pune Works',
                'parents_occupation' => 'CRISIL AA+, Listed Energy Equipment Leader',
                'family_annual_income' => '₹4,50,00,000',
                'finance_source' => 'Corporate Direct Credit',
                'preferred_country' => 'Unit 3 - Heat Exchangers',
                'preferred_college' => 'Chinchwad Boiler Assembly Bay',
                'preferred_course' => 'Shell & Tube Heat Exchanger (TEMA Class R)',
                'enrolled_date' => Carbon::now()->subDays(10)->format('Y-m-d'),
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(10),
            ],
        ];

        foreach ($clients as $c) {
            Client::create($c);
        }

        // 5. Seed Deals / Sales Pipeline (leads table)
        $deals = [
            [
                'name' => 'IOCL Vadodara Expansion RFQ',
                'email' => 'procure@iocl.co.in',
                'phone' => '+91 265 223 8000',
                'location' => 'Heavy Pressure Vessel (150 Bar ASME)',
                'type' => 'hot',
                'status' => 'New',
                'notes' => json_encode([
                    ['id' => '1', 'text' => 'Received technical data sheet for 3 units of 150 bar pressure vessels.', 'author' => 'Super Admin', 'time' => 'Sep 21, 10:30 AM'],
                    ['id' => '2', 'text' => 'Commercial quotation submitted at ₹1.35 Cr total. Awaiting review.', 'author' => 'Super Admin', 'time' => 'Sep 22, 03:15 PM'],
                ]),
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(3),
            ],
            [
                'name' => 'Tata Projects - Steel Silo Package',
                'email' => 'tenders@tataprojects.com',
                'phone' => '+91 22 6623 8800',
                'location' => 'Bulk Chemical Storage Silo (500 MT)',
                'type' => 'warm',
                'status' => 'Active',
                'notes' => json_encode([
                    ['id' => '1', 'text' => 'Technical qualification stage completed. Vendor approval approved.', 'author' => 'Rajesh Sharma', 'time' => 'Sep 20, 11:00 AM'],
                ]),
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(6),
            ],
            [
                'name' => 'Adani Total Gas - LNG Tanks',
                'email' => 'vendor.connect@adani.com',
                'phone' => '+91 79 2555 5555',
                'location' => 'Cryogenic Liquid Storage Vessel (Double Wall)',
                'type' => 'cold',
                'status' => 'Pending',
                'notes' => json_encode([
                    ['id' => '1', 'text' => 'Initial enquiry received via industrial expo. Feasibility study under review.', 'author' => 'Super Admin', 'time' => 'Sep 18, 04:00 PM'],
                ]),
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(10),
            ],
            [
                'name' => 'HPCL Mittal Energy - Refinery Spare Shell',
                'email' => 'purchases@hmel.in',
                'phone' => '+91 164 308 1000',
                'location' => 'Shell & Tube Heat Exchanger (TEMA Class R)',
                'type' => 'approved',
                'status' => 'Active',
                'notes' => json_encode([
                    ['id' => '1', 'text' => 'PO Issued #HMEL/PO/2026/891. Advance payment confirmed.', 'author' => 'Super Admin', 'time' => 'Sep 19, 02:20 PM'],
                ]),
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(12),
            ],
            [
                'name' => 'Jindal Steel & Power - Machined Nozzles',
                'email' => 'scm@jindalsteel.com',
                'phone' => '+91 11 4146 2000',
                'location' => 'Heavy CNC Machined Flanges & Nozzles',
                'type' => 'dead',
                'status' => 'Inactive',
                'notes' => json_encode([
                    ['id' => '1', 'text' => 'Client postponed project expansion to Q2 next fiscal.', 'author' => 'Rajesh Sharma', 'time' => 'Sep 15, 05:00 PM'],
                ]),
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(20),
            ],
        ];

        foreach ($deals as $d) {
            Lead::create($d);
        }

        // 6. Seed Raw Enquiries & Inbound RFQs (raw_leads table)
        $rawEnquiries = [
            [
                'name' => 'Deepak Fertilizers Corp',
                'email' => 'purchases@dfpcl.com',
                'phone' => '+91 20 6645 8000',
                'source' => 'Direct RFQ',
                'status' => 'New',
                'dateAdded' => Carbon::now()->subDays(1)->format('Y-m-d'),
                'notes' => 'Enquiry for 2x Reaction Columns in SS316L for nitric acid plant.',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(1),
            ],
            [
                'name' => 'Gujarat State Fertilizers & Chemicals',
                'email' => 'procurement@gsfcltd.com',
                'phone' => '+91 265 224 0000',
                'source' => 'Industrial Expo',
                'status' => 'Contacted',
                'dateAdded' => Carbon::now()->subDays(3)->format('Y-m-d'),
                'notes' => 'Met at ChemTECH Expo 2026. Requested catalog for shell & tube exchangers.',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(3),
            ],
            [
                'name' => 'Nuclear Power Corporation (NPCIL)',
                'email' => 'tenders@npcil.nic.in',
                'phone' => '+91 22 2599 3000',
                'source' => 'GeM / Tender Portal',
                'status' => 'Qualified',
                'dateAdded' => Carbon::now()->subDays(5)->format('Y-m-d'),
                'notes' => 'Tender tender-ref-9812 for heavy forged flanges and NDT testing services.',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(5),
            ],
            [
                'name' => 'Engineers India Limited (EIL)',
                'email' => 'eil.vendor@eil.co.in',
                'phone' => '+91 11 2676 2121',
                'source' => 'Client Referral',
                'status' => 'New',
                'dateAdded' => Carbon::now()->subDays(7)->format('Y-m-d'),
                'notes' => 'Consultancy project referral from BPCL refinery modernization.',
                'user_id' => $userId,
                'created_at' => Carbon::now()->subDays(7),
            ],
        ];

        foreach ($rawEnquiries as $ri) {
            RawLead::create($ri);
        }
    }
}
