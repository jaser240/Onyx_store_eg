import { Link } from "wouter";
import { Product } from "@workspace/api-client-react/src/generated/api.schemas";
import { format } from "date-fns";

export function ProductCard({ product }: { product: Product }) {
  const handleOrder = () => {
    // Increment orders in localStorage
    const currentOrders = parseInt(localStorage.getItem("onyx_orders") || "0", 10);
    localStorage.setItem("onyx_orders", (currentOrders + 1).toString());
    
    // Dispatch custom event to trigger creature update
    window.dispatchEvent(new Event("onyx_order_placed"));

    // Open WhatsApp
    const message = encodeURIComponent(`مرحبا، أريد طلب: ${product.name} - السعر: ${product.price} جنيه`);
    window.open(`https://wa.me/201000000000?text=${message}`, "_blank");
  };

  return (
    <div className="group relative flex flex-col bg-black border border-white/10 overflow-hidden">
      <div className="aspect-[3/4] overflow-hidden bg-zinc-900 relative">
        {product.section === "limited_edition" && product.limitedEditionExpiry && (
          <div className="absolute top-4 left-4 z-10 bg-white text-black text-xs font-bold px-2 py-1 uppercase tracking-widest">
            Limited
          </div>
        )}
        <img 
          src={product.imageUrl} 
          alt={product.name}
          className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = "/fallback-product.png";
          }}
        />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex flex-col justify-end p-6">
          <button 
            onClick={handleOrder}
            className="w-full bg-white text-black font-bold py-4 uppercase tracking-widest hover:bg-gray-200 transition-colors"
            disabled={!product.inStock}
          >
            {product.inStock ? "اطلب دلوقتي" : "OUT OF STOCK"}
          </button>
        </div>
      </div>
      <div className="p-4">
        <h3 className="text-lg font-bold uppercase tracking-wider text-white truncate">{product.name}</h3>
        <p className="text-gray-400 mt-1">{product.price.toLocaleString()} EGP</p>
      </div>
    </div>
  );
}
