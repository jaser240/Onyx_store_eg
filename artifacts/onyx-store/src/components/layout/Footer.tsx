import { Link } from "wouter";

export function Footer() {
  return (
    <footer className="border-t border-white/10 py-12 px-6 mt-20">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <h3 className="text-xl font-bold tracking-widest mb-4">ONYX</h3>
          <p className="text-gray-500 text-sm">Own the dark. Premium streetwear for the chosen few.</p>
        </div>
        <div>
          <h4 className="font-bold mb-4 uppercase tracking-wider">Shop</h4>
          <ul className="space-y-2 text-gray-500 text-sm">
            <li><Link href="/shop?section=new_collection" className="hover:text-white transition-colors">New Collection</Link></li>
            <li><Link href="/shop?section=best_sellers" className="hover:text-white transition-colors">Best Sellers</Link></li>
            <li><Link href="/shop?section=limited_edition" className="hover:text-white transition-colors">Limited Edition</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold mb-4 uppercase tracking-wider">Support</h4>
          <ul className="space-y-2 text-gray-500 text-sm">
            <li><Link href="/help" className="hover:text-white transition-colors">FAQ</Link></li>
            <li><Link href="/help" className="hover:text-white transition-colors">Shipping & Returns</Link></li>
            <li><Link href="/help" className="hover:text-white transition-colors">Contact Us</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-bold mb-4 uppercase tracking-wider">Legal</h4>
          <ul className="space-y-2 text-gray-500 text-sm">
            <li><Link href="#" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            <li><Link href="#" className="hover:text-white transition-colors">Terms of Service</Link></li>
            <li><Link href="/admin" className="hover:text-white transition-colors text-xs opacity-50 mt-4 block">Admin Login</Link></li>
          </ul>
        </div>
      </div>
      <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-white/10 text-center text-gray-600 text-xs">
        &copy; {new Date().getFullYear()} ONYX. All rights reserved.
      </div>
    </footer>
  );
}
