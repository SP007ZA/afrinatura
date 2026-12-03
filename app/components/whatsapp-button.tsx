export function WhatsAppButton() {
  return (
    <a
      href="https://wa.me/27834985907?text=Hello%20Afrinatura%2C%20I%20have%20a%20question."
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Afrinatura on WhatsApp"
      title="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-[60] grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 hover:bg-[#1ebe5d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
    >
      <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" className="h-8 w-8">
        <path d="M16.04 2.67A13.27 13.27 0 0 0 4.65 22.76L2.6 29.33l6.73-1.98A13.26 13.26 0 1 0 16.04 2.67Zm0 24.1c-2.03 0-4.02-.54-5.77-1.57l-.41-.24-3.99 1.17 1.2-3.88-.27-.42a10.79 10.79 0 1 1 9.24 4.94Zm5.93-8.08c-.33-.17-1.94-.96-2.24-1.07-.3-.11-.52-.17-.74.17-.22.33-.85 1.07-1.04 1.29-.19.22-.39.25-.71.08-.33-.17-1.38-.51-2.63-1.62-.97-.87-1.63-1.94-1.82-2.27-.19-.33-.02-.51.14-.68.15-.15.33-.39.5-.58.17-.19.22-.33.33-.55.11-.22.06-.41-.03-.58-.08-.17-.74-1.79-1.01-2.45-.27-.64-.54-.55-.74-.56h-.63c-.22 0-.58.08-.88.41-.3.33-1.15 1.13-1.15 2.76 0 1.62 1.18 3.19 1.34 3.41.17.22 2.32 3.54 5.62 4.96.79.34 1.4.54 1.88.69.79.25 1.51.22 2.08.14.63-.09 1.94-.8 2.21-1.57.28-.77.28-1.43.19-1.57-.08-.14-.3-.22-.63-.39Z" />
      </svg>
    </a>
  );
}
