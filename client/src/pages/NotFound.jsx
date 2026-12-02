import { Link } from "react-router-dom";

function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <p className="text-7xl" aria-hidden="true">🐕‍🦺</p>
      <h1 className="mt-4 text-3xl font-extrabold">Page not found</h1>
      <p className="mt-2 text-stone-500">This page wandered off. Let's get you back on the trail.</p>
      <div className="mt-6 flex gap-2">
        <Link to="/" className="btn-outline">Home</Link>
        <Link to="/pets" className="btn-primary">Find a pet</Link>
      </div>
    </div>
  );
}

export default NotFound;
