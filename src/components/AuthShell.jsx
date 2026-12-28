import { motion } from "motion/react";
import Logo from "./Logo";
import { Words } from "./ui";

export default function AuthShell({ title, intro, children }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <title>{`${title} | HomeTrace`}</title>
      <aside className="relative hidden overflow-hidden bg-brand lg:block">
        <img src="/brand/verify-trace.webp" alt="" className="absolute inset-0 size-full object-cover" />
        <motion.img
          src="/brand/verify-photo.webp"
          alt=""
          className="absolute inset-0 size-full object-cover"
          initial={{ clipPath: "circle(0% at 50% 60%)" }}
          animate={{ clipPath: ["circle(0% at 50% 60%)", "circle(22% at 30% 70%)", "circle(22% at 68% 50%)", "circle(120% at 50% 60%)"] }}
          transition={{ duration: 3.4, times: [0, 0.25, 0.6, 1], ease: "easeInOut" }}
        />
      </aside>
      <main className="flex flex-col px-5 py-6 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <Words as="h1" onLoad text={title} className="h-section" />
          {intro && <p className="mt-3 text-muted">{intro}</p>}
          <motion.div className="mt-8" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

export function FormError({ children }) {
  return (
    <div role="alert">
      {children && (
        <motion.p key={children} initial={{ x: 0 }} animate={{ x: [0, -9, 9, -6, 6, 0] }} transition={{ duration: 0.4 }} className="rounded-xl bg-[#fdecea] px-4 py-3 text-[15px] text-bad">
          {children}
        </motion.p>
      )}
    </div>
  );
}
