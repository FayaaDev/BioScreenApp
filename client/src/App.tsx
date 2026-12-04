import { Switch, Route, Redirect } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { queryClient } from "./lib/queryClient";
import Admin from "@/pages/admin";
import NotFound from "@/pages/not-found";

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <Switch>
        <Route path="/admin" component={Admin} />
        <Route path="/"><Redirect to="/admin" /></Route>
        <Route component={NotFound} />
      </Switch>
    </QueryClientProvider>
  );
}
