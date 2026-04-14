import { Link } from "wouter";
import { useLanguage } from "@/hooks/useLanguage";

export function Footer() {
  const { t } = useLanguage();
  const f = t.footer;

  return (
    <footer className="border-t border-black/8 py-12 md:py-16 px-4 md:px-6 mt-12 md:mt-20 bg-white">
      <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-10">
        <div className="col-span-2 md:col-span-1">
          <h3 className="text-2xl font-black tracking-[0.2em] mb-3 text-black">ONYX</h3>
          <p className="text-neutral-400 text-sm leading-relaxed">{f.tagline}</p>
          <a
            href="https://wa.me/201214540380"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 mt-4 bg-green-600 hover:bg-green-500 text-white font-bold text-xs uppercase tracking-widest px-4 py-2.5 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 shrink-0">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            تواصل معنا
          </a>
        </div>

        <div>
          <h4 className="font-black mb-4 uppercase tracking-wider text-xs text-black">{f.shop}</h4>
          <ul className="space-y-2.5 text-neutral-400 text-sm">
            <li><Link href="/shop?section=new_collection" className="hover:text-black transition-colors">{f.links.new}</Link></li>
            <li><Link href="/shop?section=best_sellers" className="hover:text-black transition-colors">{f.links.best}</Link></li>
            <li><Link href="/shop?section=limited_edition" className="hover:text-black transition-colors">{f.links.limited}</Link></li>
            <li><Link href="/wishlist" className="hover:text-black transition-colors">{f.links.wishlist}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-black mb-4 uppercase tracking-wider text-xs text-black">{f.support}</h4>
          <ul className="space-y-2.5 text-neutral-400 text-sm">
            <li><Link href="/help" className="hover:text-black transition-colors">{f.supportLinks.faq}</Link></li>
            <li><Link href="/help" className="hover:text-black transition-colors">{f.supportLinks.shipping}</Link></li>
            <li><a href="https://wa.me/201214540380" target="_blank" rel="noreferrer" className="hover:text-black transition-colors">{f.supportLinks.contact}</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-black mb-4 uppercase tracking-wider text-xs text-black">{f.info}</h4>
          <ul className="space-y-2.5 text-neutral-400 text-sm">
            <li><Link href="#" className="hover:text-black transition-colors">{f.infoLinks.privacy}</Link></li>
            <li><Link href="#" className="hover:text-black transition-colors">{f.infoLinks.terms}</Link></li>
            <li><Link href="/admin" className="hover:text-black transition-colors text-xs opacity-30 mt-4 block">{f.infoLinks.admin}</Link></li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto mt-10 pt-8 border-t border-black/6 flex flex-col sm:flex-row items-center justify-between gap-3 text-neutral-400 text-xs">
        <span>{f.copyright(new Date().getFullYear())}</span>
        <div className="flex gap-6">
          <a href="https://wa.me/201214540380" target="_blank" rel="noreferrer" className="hover:text-black transition-colors font-medium">WhatsApp</a>
          <Link href="/shop" className="hover:text-black transition-colors font-medium">المتجر</Link>
        </div>
      </div>
    </footer>
  );
}
