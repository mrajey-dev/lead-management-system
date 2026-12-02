import React, { useState } from 'react';
import { Factory, ShieldCheck, Wrench, Settings, Truck, Flame, X } from 'lucide-react';

export default function Services() {
  const [selectedService, setSelectedService] = useState(null);
  const services = [
    {
      id: 1,
      title: 'Custom Metal Fabrication & Welding',
      description: 'Precision plate bending, shell rolling, and automated SAW / TIG / MIG welding certified under ASME Section IX and IBR standards.',
      icon: <Factory size={24} />,
      color: 'blue'
    },
    {
      id: 2,
      title: 'NDT & Quality Testing (QA/QC)',
      description: 'Comprehensive non-destructive testing including Hydrostatic testing up to 350 bar, Radiography (RT), Ultrasonic (UT), and Dye Penetrant inspection.',
      icon: <ShieldCheck size={24} />,
      color: 'green'
    },
    {
      id: 3,
      title: 'Precision CNC Machining & Drilling',
      description: 'Heavy vertical boring, deep tube sheet drilling, and multi-axis CNC milling for large industrial flanges and custom machine assemblies.',
      icon: <Settings size={24} />,
      color: 'yellow'
    },
    {
      id: 4,
      title: 'Surface Treatment & Epoxy Coating',
      description: 'Automated grit & shot blasting to Sa 2.5 cleanliness followed by high-build epoxy, polyurethane lining, and hot-dip galvanizing.',
      icon: <Flame size={24} />,
      color: 'orange'
    },
    {
      id: 5,
      title: 'Turnkey Rigging & On-Site Erection',
      description: 'Full on-site mechanical erection, heavy crane rigging, structural piping alignment, and hydro-testing for processing plants and storage terminals.',
      icon: <Truck size={24} />,
      color: 'blue'
    },
    {
      id: 6,
      title: 'Preventive Overhaul & AMC Contracts',
      description: 'Scheduled re-tubing of heat exchangers, vessel relining, gasket replacement, and emergency maintenance support for continuous-process plants.',
      icon: <Wrench size={24} />,
      color: 'green'
    }
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
      {services.map((service) => (
        <div key={service.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div className={`stat-icon ${service.color}`} style={{ width: '48px', height: '48px' }}>
              {service.icon}
            </div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--text-main)' }}>{service.title}</h3>
          </div>
          <p style={{ color: 'var(--text-muted)', lineHeight: '1.6', margin: 0 }}>
            {service.description}
          </p>
          <div style={{ marginTop: 'auto', paddingTop: '1.5rem' }}>
            <button className="secondary-btn" style={{ width: '100%' }} onClick={() => setSelectedService(service)}>
              View Details
            </button>
          </div>
        </div>
      ))}

      {selectedService && (
        <div className="modal-overlay fadeIn">
          <div className="modal-content slideUp" style={{ maxWidth: '500px', padding: '2rem' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <div className={`stat-icon ${selectedService.color}`} style={{ width: '56px', height: '56px', margin: 0, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {selectedService.icon}
                </div>
                <div>
                  <h2 style={{ margin: '0 0 0.25rem 0', fontSize: '1.25rem', color: 'var(--text-main)', fontWeight: 700 }}>
                    {selectedService.title}
                  </h2>
                  <span style={{ fontSize: '0.85rem', color: 'var(--primary-main)', fontWeight: 600 }}>Premium Service</span>
                </div>
              </div>
              <button className="icon-btn" onClick={() => setSelectedService(null)} style={{ background: 'transparent', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>
            
            <div style={{ color: 'var(--text-main)', lineHeight: '1.6', marginBottom: '2rem' }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontWeight: 600, fontSize: '0.95rem' }}>Service Overview</h4>
              <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.9rem', backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                {selectedService.description}
              </p>
            </div>

            <div style={{ marginBottom: '2rem' }}>
              <h4 style={{ margin: '0 0 1rem 0', fontWeight: 600, fontSize: '0.95rem' }}>What's Included</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✓</div>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Dedicated 1-on-1 expert consultation</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✓</div>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Comprehensive documentation review</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✓</div>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>24/7 priority support channel</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✓</div>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Progress tracking via dashboard</span>
                </div>
              </div>
            </div>

            <div className="form-actions" style={{ paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)' }}>
              <button className="primary-btn" style={{ width: '100%' }} onClick={() => setSelectedService(null)}>
                Close Details
              </button>
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
}
