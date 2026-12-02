import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="mt-16 border-t border-orange-100 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div>
          <p className="text-lg font-extrabold">🐾 PawHaven</p>
          <p className="mt-2 text-sm text-stone-500">Connecting pets who need a home with the people who will love them, together with shelters and foster parents.</p>
        </div>
        <div className="text-sm">
          <p className="font-extrabold">Adopt</p>
          <ul className="mt-2 space-y-1 text-stone-500">
            <li><Link to="/pets?species=dog" className="hover:text-orange-600">Dogs</Link></li>
            <li><Link to="/pets?species=cat" className="hover:text-orange-600">Cats</Link></li>
            <li><Link to="/pets?ageGroup=senior" className="hover:text-orange-600">Senior pets</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-extrabold">Get involved</p>
          <ul className="mt-2 space-y-1 text-stone-500">
            <li><Link to="/register?role=shelter" className="hover:text-orange-600">List your shelter</Link></li>
            <li><Link to="/register?role=foster" className="hover:text-orange-600">Become a foster parent</Link></li>
            <li><Link to="/shelters" className="hover:text-orange-600">Find shelters near you</Link></li>
          </ul>
        </div>
      </div>
      <p className="pb-6 text-center text-xs text-stone-400">© {new Date().getFullYear()} PawHaven</p>
    </footer>
  );
}

export default Footer;
