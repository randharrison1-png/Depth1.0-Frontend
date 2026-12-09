import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Depth1.0 · Locked" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <section className="panel flex w-full max-w-sm flex-col gap-6 p-6">
        <div className="flex flex-col gap-2">
          <span className="display-metric text-3xl tracking-wider">DEPTH1.0.</span>
          <span className="label">Private dashboard · enter password</span>
        </div>
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
