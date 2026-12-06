import { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('Order & Delivery Inquiry');
  const [message, setMessage] = useState('');

  const handleOpenMailClient = (e) => {
    e.preventDefault();
    const bodyText = `Name: ${name || 'Customer'}\n\n${message}`;
    const mailtoUrl = `mailto:support@tazivo.org?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
    window.location.href = mailtoUrl;
  };

  return (
    <section className="section">
      <div className="container">
        <div style={{ maxWidth: 680, marginBottom: '2rem' }}>
          <h1 className="section-title">Contact Tazivo Organic</h1>
          <p className="section-subtitle">
            Have questions about organic farm certifications, orders, or becoming a partner supplier?
          </p>
        </div>

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h2 style={{ fontSize: '1.35rem', marginBottom: 0 }}>Support Channels</h2>

            <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}>
              <Mail size={20} color="#2d6a4f" style={{ marginTop: 3 }} />
              <div>
                <strong>Email Support</strong>
                <div style={{ color: 'var(--text-secondary)' }}>
                  <a href="mailto:support@tazivo.org" style={{ color: 'var(--green-700)', fontWeight: 500 }}>
                    support@tazivo.org
                  </a>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}>
              <Phone size={20} color="#2d6a4f" style={{ marginTop: 3 }} />
              <div>
                <strong>Customer & Farm Desk</strong>
                <div style={{ color: 'var(--text-secondary)' }}>+880 1711-000001</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}>
              <MapPin size={20} color="#2d6a4f" style={{ marginTop: 3 }} />
              <div>
                <strong>Distribution Hub</strong>
                <div style={{ color: 'var(--text-secondary)' }}>Dhanmondi, Dhaka 1205, Bangladesh</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}>
              <Clock size={20} color="#2d6a4f" style={{ marginTop: 3 }} />
              <div>
                <strong>Support Hours</strong>
                <div style={{ color: 'var(--text-secondary)' }}>Saturday – Thursday, 9:00 AM – 7:00 PM</div>
              </div>
            </div>
          </div>

          <form className="card card-body" onSubmit={handleOpenMailClient}>
            <h2 style={{ fontSize: '1.35rem', marginBottom: '0.4rem' }}>Compose Email Inquiry</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: 0, marginBottom: '1.1rem' }}>
              Submitting opens your default email client addressed directly to our support team.
            </p>

            <div className="form-group">
              <label className="form-label" htmlFor="contact-name">Your Name</label>
              <input
                id="contact-name"
                className="input"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ayesha Rahman"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="contact-subject">Topic</label>
              <select
                id="contact-subject"
                className="select"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                <option value="Order & Delivery Inquiry">Order & Delivery Inquiry</option>
                <option value="Farmer Partnership Application">Farmer Partnership Application</option>
                <option value="Organic Quality & Certification">Organic Quality & Certification</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="contact-msg">Message</label>
              <textarea
                id="contact-msg"
                className="textarea"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we help you?"
              />
            </div>

            <button type="submit" className="btn btn-primary">
              <Send size={16} /> Open Email Draft
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
