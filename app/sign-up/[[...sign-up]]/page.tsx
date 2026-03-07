// app/sign-up/[[...sign-up]]/page.tsx
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-bg noise-bg">
            <SignUp />
        </div>
    );
}
