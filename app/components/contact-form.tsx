'use client';

import { FormEvent, useState } from 'react';

type Status = 'idle' | 'success' | 'error';

export function ContactForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget; // capture BEFORE await
    setSending(true);
    setStatus('idle');
    setMessage('');

    const formData = new FormData(form);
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

      if (!response.ok) {
        throw new Error('Please complete all required fields and try again.');
      }

      setStatus('success');
      setMessage('Thank you. Our team will be in touch shortly.');
      form.reset(); // safe — uses captured reference
    } catch (error) {
      setStatus('error');
      setMessage(
        error instanceof Error ? error.message : 'Unable to send your enquiry.',
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-4 rounded-2xl border border-brand/10 bg-white p-5 sm:p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          Name
          <input
            required
            name="name"
            className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3"
          />
        </label>
        <label>
          Email
          <input
            required
            type="email"
            name="email"
            className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3"
          />
        </label>
        <label>
          Phone
          <input
            name="phone"
            className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3"
          />
        </label>
        <label>
          Subject
          <input
            name="subject"
            className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3"
          />
        </label>
      </div>
      <label>
        Message
        <textarea
          required
          name="message"
          rows={6}
          className="mt-1 w-full rounded-lg border border-brand/20 px-3 py-3"
        />
      </label>

      {message && (
        <p
          role="status"
          aria-live="polite"
          className={
            status === 'success'
              ? 'rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800'
              : 'rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800'
          }
        >
          {message}
        </p>
      )}

      <button
        disabled={sending}
        className="rounded-lg bg-brand px-5 py-3 font-semibold text-white disabled:opacity-50"
      >
        {sending ? 'Sending…' : 'Send enquiry'}
      </button>
    </form>
  );
}