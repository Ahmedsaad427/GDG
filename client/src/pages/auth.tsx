import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { GDGLogo, GoogleColors } from "@/components/gdg-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import { SiGoogle } from "react-icons/si";

type AuthMode = "signin" | "signup" | "forgot-password";

export default function AuthPage() {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { signInWithEmail, signUpWithEmail, signInWithGoogle, resetPassword } = useAuth();

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (mode === "signin") {
        await signInWithEmail(email, password);
        navigate("/");
      } else if (mode === "signup") {
        const result = await signUpWithEmail(email, password, { firstName, lastName });
        if (result.user && !result.session) {
          toast({
            title: "Check your email",
            description: "We sent you a confirmation link. Please check your email to verify your account.",
          });
        } else {
          navigate("/");
        }
      } else if (mode === "forgot-password") {
        await resetPassword(email);
        toast({
          title: "Password reset email sent",
          description: "Check your email for a link to reset your password.",
        });
        setMode("signin");
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Something went wrong. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setIsLoading(true);
    try {
      await signInWithGoogle();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to sign in with Google.",
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              <GDGLogo className="h-9 w-9" />
              <div className="flex flex-col">
                <span className="text-lg font-semibold leading-tight">GDG on Campus</span>
                <span className="text-xs text-muted-foreground leading-tight">BNU</span>
              </div>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </nav>

      <main className="pt-16 flex items-center justify-center min-h-screen">
        <div className="w-full max-w-md px-4 py-8">
          <div className="mb-8 text-center">
            <GoogleColors />
          </div>

          <Card className="border-0 shadow-lg">
            <CardHeader className="space-y-1 text-center">
              <CardTitle className="text-2xl font-bold">
                {mode === "signin" && "Welcome back"}
                {mode === "signup" && "Create an account"}
                {mode === "forgot-password" && "Reset password"}
              </CardTitle>
              <CardDescription>
                {mode === "signin" && "Sign in to your GDG account"}
                {mode === "signup" && "Join the GDG community today"}
                {mode === "forgot-password" && "Enter your email to reset your password"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {mode !== "forgot-password" && (
                <>
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    onClick={handleGoogleAuth}
                    disabled={isLoading}
                    data-testid="button-google-auth"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <SiGoogle className="h-4 w-4" />
                    )}
                    Continue with Google
                  </Button>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
                    </div>
                  </div>
                </>
              )}

              <form onSubmit={handleEmailAuth} className="space-y-4">
                {mode === "signup" && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First name</Label>
                      <Input
                        id="firstName"
                        placeholder="John"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        disabled={isLoading}
                        data-testid="input-first-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last name</Label>
                      <Input
                        id="lastName"
                        placeholder="Doe"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        disabled={isLoading}
                        data-testid="input-last-name"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading}
                    data-testid="input-email"
                  />
                </div>

                {mode !== "forgot-password" && (
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={isLoading}
                      minLength={6}
                      data-testid="input-password"
                    />
                  </div>
                )}

                <Button type="submit" className="w-full gap-2" disabled={isLoading} data-testid="button-submit-auth">
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Mail className="h-4 w-4" />
                  )}
                  {mode === "signin" && "Sign in with Email"}
                  {mode === "signup" && "Create Account"}
                  {mode === "forgot-password" && "Send Reset Link"}
                </Button>
              </form>

              <div className="space-y-2 text-center text-sm">
                {mode === "signin" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setMode("forgot-password")}
                      className="text-primary hover:underline"
                      data-testid="link-forgot-password"
                    >
                      Forgot password?
                    </button>
                    <p className="text-muted-foreground">
                      Don't have an account?{" "}
                      <button
                        type="button"
                        onClick={() => setMode("signup")}
                        className="text-primary hover:underline"
                        data-testid="link-signup"
                      >
                        Sign up
                      </button>
                    </p>
                  </>
                )}
                {mode === "signup" && (
                  <p className="text-muted-foreground">
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => setMode("signin")}
                      className="text-primary hover:underline"
                      data-testid="link-signin"
                    >
                      Sign in
                    </button>
                  </p>
                )}
                {mode === "forgot-password" && (
                  <button
                    type="button"
                    onClick={() => setMode("signin")}
                    className="flex items-center justify-center gap-2 mx-auto text-primary hover:underline"
                    data-testid="link-back-signin"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to sign in
                  </button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
