'use client';

import { FormEvent, useState } from 'react';

export function ContactForm() {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setMessage('');
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('name'),
          email: formData.get('email'),
          phone: formData.get('phone'),
          subject: formData.get('subject'),
          message: formData.get('message'),
        }),
      });
      if (!response.ok) throw new Error('Please complete all required fields and try again.');
      setMessage('Thank you. Our team will be in touch.');
      event.currentTarget.reset();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to send your enquiry.');
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-brand/10 bg-white p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Name<input required name="name" className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" /></label>
        <label>Email<input required type="email" name="email" className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" /></label>
        <label>Phone<input name="phone" className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" /></label>
        <label>Subject<input name="subject" className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" /></label>
      </div>
      <label>Message<textarea required name="message" rows={6} className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3" /></label>
      {message && <p role="status" className="text-sm text-brand">{message}</p>}
      <button disabled={sending} className="rounded-lg bg-brand px-5 py-3 font-semibold text-white disabled:opacity-50">
        {sending ? 'Sending…' : 'Send enquiry'}
      </button>
    </form>
  );
}
