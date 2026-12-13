import FocusHeader from "@/components/FocusHeader";
import FocusFooter from "@/components/FocusFooter";

// Sign in, sign up and password pages: nothing to distract from the form
export default function FocusLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <FocusHeader />
      <div className="flex-1">{children}</div>
      <FocusFooter />
    </>
  );
}
