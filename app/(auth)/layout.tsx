export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="container-x grid min-h-[70vh] place-items-center py-12"><div className="card w-full max-w-md p-7 sm:p-9">{children}</div></div>;
}
