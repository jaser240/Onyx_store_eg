import { Switch, Route, Router as WouterRouter } from "wouter";
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Shop from "@/pages/shop";
import Admin from "@/pages/admin";
import Help from "@/pages/help";
import ProductDetail from "@/pages/product";
import Wishlist from "@/pages/wishlist";
import MyOrders from "@/pages/my-orders";
import Account from "@/pages/account";
import { Layout } from "@/components/layout/Layout";
import { SmartOffers } from "@/components/SmartOffers";
import { SmartBehavior } from "@/components/SmartBehavior";
import { CartProvider } from "@/hooks/useCart";
import { WishlistProvider } from "@/hooks/useWishlist";
import { ThemeProvider } from "@/hooks/useTheme";
import { LanguageProvider } from "@/hooks/useLanguage";
import { AuthProvider } from "@/hooks/useAuth";
import { AuthModal } from "@/components/AuthModal";
import { captureReferralFromUrl } from "@/lib/rewards";

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/shop" component={Shop} />
        <Route path="/product/:id" component={ProductDetail} />
        <Route path="/wishlist" component={Wishlist} />
        <Route path="/my-orders" component={MyOrders} />
        <Route path="/account" component={Account} />
        <Route path="/admin" component={Admin} />
        <Route path="/help" component={Help} />
        <Route component={NotFound} />
      </Switch>
      <SmartOffers />
      <SmartBehavior />
      <AuthModal />
    </Layout>
  );
}

function App() {
  useEffect(() => {
    captureReferralFromUrl();
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <CartProvider>
                <WishlistProvider>
                  <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
                    <Router />
                  </WouterRouter>
                  <Toaster />
                </WishlistProvider>
              </CartProvider>
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
