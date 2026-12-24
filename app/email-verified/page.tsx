import Link from "next/link";

const TEXT = {
  success: ["Your email is confirmed", "Your place on the waitlist is saved."],
  invalid: [
    "This link does not work",
    "It may be older than 24 hours. Enter your email again to get a new one.",
  ],
  error: ["Something went wrong", "Please open the link again in a minute."],
} as const;

export const metadata = { robots: { index: false } };

const Page = async ({
  searchParams,
}: { searchParams: Promise<{ result?: string }> }) => {
  const { result } = await searchParams;
  const [title, text] =
    TEXT[result === "success" || result === "error" ? result : "invalid"];

  return (
    <main className="mx-auto mt-24 max-w-md px-4 text-center">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-3 text-neutral-600">{text}</p>
      <Link href="/" className="mt-6 inline-block underline">
        Back to the waitlist
      </Link>
    </main>
  );
};

export default Page;
