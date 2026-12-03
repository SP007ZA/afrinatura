export default function ForbiddenAdminPage() {
  return (
    <div className="mx-auto max-w-lg rounded-xl border border-stone-200 bg-white p-6">
      <h1 className="text-xl font-semibold">Access not available</h1>
      <p className="mt-2 text-sm text-stone-600">Your staff account does not have permission to view this section. Contact a Super Admin if you need access.</p>
      <p className="mt-4 text-sm text-stone-600">Use an available section from the navigation menu.</p>
    </div>
  );
}
