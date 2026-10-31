import { useEffect, useRef, type ComponentType, type ReactNode } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { dark } from "@clerk/themes";
import { Redirect, Route, Switch, useLocation, Router as WouterRouter } from "wouter";
import { useGetProfile } from "@workspace/api-client-react";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AppShell } from "@/components/app-shell";
import { LogoMark, Skel } from "@/components/hr";
import Landing from "@/pages/landing";
import Onboarding from "@/pages/onboarding";
import Today from "@/pages/today";
import Approvals from "@/pages/approvals";
import MatchDetailPage from "@/pages/match-detail";
import Pending from "@/pages/pending";
import Applications from "@/pages/applications";
import Connections from "@/pages/connections";
import ProfilePage from "@/pages/profile";
import { PitchDeckViewer, PublicPitchPage } from "@/pages/pitch";

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1, refetchOnWindowFocus: true } } });

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
}

const clerkAppearance = {
  theme: dark,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
    socialButtonsVariant: "blockButton" as const,
  },
  variables: {
    colorPrimary: "#6E6BFF",
    colorForeground: "#ECEEF3",
    colorMutedForeground: "#A3A8B8",
    colorDanger: "#FF7A7A",
    colorBackground: "#151821",
    colorInput: "#0F1118",
    colorInputForeground: "#ECEEF3",
    colorNeutral: "#ECEEF3",
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif",
    borderRadius: "12px",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[#151821] rounded-[24px] w-[440px] max-w-full overflow-hidden border border-[#262A36] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none px-8 pt-8",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "!text-[#ECEEF3] !text-[22px] !font-medium !tracking-[-0.02em]",
    headerSubtitle: "!text-[#A3A8B8] !text-[13px]",
    socialButtonsBlockButtonText: "!text-[#ECEEF3] !font-medium",
    formFieldLabel: "!text-[#C3C7D4] !text-[12px] !font-medium",
    footerActionLink: "!text-[#B5B3FF] !font-medium",
    footerActionText: "!text-[#A3A8B8]",
    dividerText: "!text-[#8A90A2]",
    identityPreviewEditButton: "!text-[#B5B3FF]",
    formFieldSuccessText: "!text-[#3DDC97]",
    alertText: "!text-[#ECEEF3]",
    logoBox: "!h-11 flex justify-center",
    logoImage: "!h-11 !w-11",
    socialButtonsBlockButton: "!bg-[#1A1D27] !border !border-[#2E3242] !rounded-[12px] !h-11",
    formButtonPrimary: "!bg-[#6E6BFF] !text-[#F7F6FF] !rounded-[12px] !h-11 !text-[14px] !font-medium !shadow-none !border !border-[#8582FF]",
    formFieldInput: "!bg-[#0F1118] !border !border-[#2E3242] !text-[#ECEEF3] !rounded-[12px] !h-11",
    footerAction: "!bg-[#11131A] !border-t !border-[#262A36] !py-4 justify-center",
    dividerLine: "!bg-[#262A36]",
    alert: "!bg-[#2A1C1F] !border !border-[#5A3036] !rounded-[12px]",
    otpCodeFieldInput: "!bg-[#0F1118] !border !border-[#2E3242] !text-[#ECEEF3]",
    formFieldRow: "!mb-1",
    main: "!gap-5",
  },
};

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-background px-4 py-12">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,#6E6BFF22,transparent)]" />
      <div className="pointer-events-none absolute bottom-[-200px] right-[-120px] h-[460px] w-[460px] rounded-full bg-[radial-gradient(closest-side,#E8C9A014,transparent)]" />
      <div className="relative">{children}</div>
      <p className="relative mt-8 max-w-sm text-center text-[12px] text-dim">
        <span className="serif text-[15px] text-sand">Your experience, never invented.</span> HireRun only writes what your CV or you can back up.
      </p>
    </div>
  );
}

function SignInPage() {
  return (
    <AuthFrame>
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </AuthFrame>
  );
}

function SignUpPage() {
  return (
    <AuthFrame>
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </AuthFrame>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function BootScreen() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-5">
      <LogoMark size={40} className="hr-pulse" />
      <Skel className="h-1.5 w-40" />
    </div>
  );
}

/** Signed-in: route to /onboarding or /app based on profile. */
function SignedInHome() {
  const { data, isLoading, isError } = useGetProfile();
  if (isLoading) return <BootScreen />;
  if (isError || !data) return <Redirect to="/app" />;
  return <Redirect to={data.onboardingComplete ? "/app" : "/onboarding"} />;
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <SignedInHome />
      </Show>
      <Show when="signed-out">
        <Landing />
      </Show>
    </>
  );
}

function OnboardingGate() {
  return (
    <>
      <Show when="signed-in">
        <Onboarding />
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

function AppGateInner({ page: Page }: { page: ComponentType }) {
  const { data, isLoading } = useGetProfile();
  if (isLoading) return <BootScreen />;
  if (data && !data.onboardingComplete) return <Redirect to="/onboarding" />;
  return (
    <AppShell>
      <Page />
    </AppShell>
  );
}

function protect(Page: ComponentType) {
  return function Protected() {
    return (
      <>
        <Show when="signed-in">
          <AppGateInner page={Page} />
        </Show>
        <Show when="signed-out">
          <Redirect to="/" />
        </Show>
      </>
    );
  };
}

const TodayRoute = protect(Today);
const ApprovalsRoute = protect(Approvals);
const MatchRoute = protect(MatchDetailPage);
const PendingRoute = protect(Pending);
const ApplicationsRoute = protect(Applications);
const ConnectionsRoute = protect(Connections);
const ProfileRoute = protect(ProfilePage);

function PitchRoute() {
  return (
    <>
      <Show when="signed-in">
        <AppShell>
          <PitchDeckViewer />
        </AppShell>
      </Show>
      <Show when="signed-out">
        <PublicPitchPage />
      </Show>
    </>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Welcome back",
            subtitle: "Your agent kept working while you were away",
          },
        },
        signUp: {
          start: {
            title: "Start your job run",
            subtitle: "Set up your truthful UAE job agent in five minutes",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <RoutedErrorBoundary>
            <Switch>
              <Route path="/" component={HomeRedirect} />
              <Route path="/sign-in/*?" component={SignInPage} />
              <Route path="/sign-up/*?" component={SignUpPage} />
              <Route path="/onboarding" component={OnboardingGate} />
              <Route path="/app" component={TodayRoute} />
              <Route path="/app/approvals" component={ApprovalsRoute} />
              <Route path="/app/matches/:id" component={MatchRoute} />
              <Route path="/app/pending" component={PendingRoute} />
              <Route path="/app/applications" component={ApplicationsRoute} />
              <Route path="/app/connections" component={ConnectionsRoute} />
              <Route path="/app/profile" component={ProfileRoute} />
              <Route path="/pitch" component={PitchRoute} />
              <Route component={NotFound} />
            </Switch>
          </RoutedErrorBoundary>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
