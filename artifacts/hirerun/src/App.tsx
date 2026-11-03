import { useEffect, useRef, type ComponentType, type ReactNode } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { Redirect, Route, Switch, useLocation, Router as WouterRouter } from "wouter";
import { useGetProfile } from "@workspace/api-client-react";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AppShell } from "@/components/app-shell";
import { LogoMark, Skel, Wordmark } from "@/components/hr";
import Landing from "@/pages/landing";
import Onboarding from "@/pages/onboarding";
import Today from "@/pages/today";
import Approvals from "@/pages/approvals";
import MatchDetailPage from "@/pages/match-detail";
import Pending from "@/pages/pending";
import Applications from "@/pages/applications";
import Connections from "@/pages/connections";
import ProfilePage from "@/pages/profile";
import Outreach from "@/pages/outreach";
import Insights from "@/pages/insights";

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
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
    socialButtonsVariant: "blockButton" as const,
  },
  variables: {
    colorPrimary: "#FF5A1F",
    colorPrimaryForeground: "#FFFFFF",
    colorForeground: "#0B0D12",
    colorMutedForeground: "#5B6070",
    colorDanger: "#E5484D",
    colorSuccess: "#1E9E6A",
    colorBackground: "#FFFFFF",
    colorInput: "#FFFFFF",
    colorInputForeground: "#0B0D12",
    colorNeutral: "#0B0D12",
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif",
    borderRadius: "12px",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-white rounded-[20px] w-[440px] max-w-full overflow-hidden border border-[#E2E5EC] shadow-[0_24px_60px_-30px_rgba(11,13,18,0.3)]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none px-8 pt-8",
    footer: "!shadow-none !border-0 !bg-[#F4F5F9] !bg-none !rounded-none",
    headerTitle: "!text-[#0B0D12] !text-[22px] !font-medium !tracking-[-0.04em]",
    headerSubtitle: "!text-[#5B6070] !text-[13px]",
    socialButtonsBlockButtonText: "!text-[#0B0D12] !font-medium",
    formFieldLabel: "!text-[#41465A] !text-[13px] !font-medium",
    footerActionLink: "!text-[#E04A10] !font-medium",
    footerActionText: "!text-[#5B6070]",
    dividerText: "!text-[#868B9B]",
    identityPreviewEditButton: "!text-[#E04A10]",
    formFieldSuccessText: "!text-[#1E9E6A]",
    alertText: "!text-[#0B0D12]",
    logoBox: "!h-11 flex justify-center",
    logoImage: "!h-11 !w-11",
    socialButtonsBlockButton: "!bg-white !border !border-[#DADDE6] !rounded-[11px] !h-11",
    formButtonPrimary: "!bg-[#FF5A1F] !text-white !rounded-[11px] !h-11 !text-[14px] !font-medium !normal-case !shadow-[0_6px_20px_-8px_#FF5A1FAA] !border-0",
    formFieldInput: "!bg-white !border !border-[#DADDE6] !text-[#0B0D12] !rounded-[12px] !h-11",
    footerAction: "!bg-transparent !py-4 justify-center",
    dividerLine: "!bg-[#E4E6EE]",
    alert: "!bg-[#FFF1EE] !border !border-[#F3C9C0] !rounded-[12px]",
    otpCodeFieldInput: "!bg-white !border !border-[#DADDE6] !text-[#0B0D12]",
    formFieldRow: "!mb-1",
    main: "!gap-5",
  },
};

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center px-4 pb-12 pt-6">
      <a href={basePath || "/"} className="mb-10 self-center md:mb-14" data-testid="link-auth-home"><Wordmark /></a>
      <div className="hr-shell relative !rounded-[30px] !p-3">{children}</div>
      <div className="mt-8 flex max-w-md flex-wrap items-center justify-center gap-2 text-center">
        {["Never invents experience", "Nothing sent without you", "Scans 09:00 and 18:00 GST"].map((t) => (
          <span key={t} className="hr-chip !bg-white !border !border-[#E4E6EE]">{t}</span>
        ))}
      </div>
      <p className="mt-4 max-w-sm text-center text-[12.5px] text-dim">HireHunt only writes what your CV or you can back up.</p>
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
const OutreachRoute = protect(Outreach);
const InsightsRoute = protect(Insights);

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
            subtitle: "HireHunt kept working while you were away",
          },
        },
        signUp: {
          start: {
            title: "Start your hunt",
            subtitle: "Set up HireHunt, your truthful UAE job agent, in five minutes",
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
              <Route path="/app/outreach" component={OutreachRoute} />
              <Route path="/app/insights" component={InsightsRoute} />
              <Route path="/app/connections" component={ConnectionsRoute} />
              <Route path="/app/profile" component={ProfileRoute} />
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
