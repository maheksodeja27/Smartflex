import Navbar from "../../components/public/Navbar";
import Footer from "../../components/public/Footer";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  HeartPulse,
  LineChart,
  Monitor,
  Radio,
  ShieldCheck,
  Smartphone,
  Users,
  Watch,
  Waves,
} from "lucide-react";


const steps = [
  {
    number: "01",
    icon: Watch,
    title: "Wearable Sensor",
    description:
      "A flex sensor captures changes in bending during a movement or flexibility exercise.",
  },
  {
    number: "02",
    icon: Radio,
    title: "Data Collection",
    description:
      "An ESP32-based prototype reads sensor signals and prepares the data for transmission.",
  },
  {
    number: "03",
    icon: Monitor,
    title: "Digital Dashboard",
    description:
      "The platform is designed to present collected measurements in an organized interface.",
  },
  {
    number: "04",
    icon: ClipboardCheck,
    title: "Assessment & Review",
    description:
      "Assessment history and progress views are intended to help users and professionals review results.",
  },
];

const features = [
  {
    icon: Activity,
    title: "Flexibility Monitoring",
    description:
      "Explore movement measurements captured through a wearable flex sensor prototype.",
  },
  {
    icon: ClipboardCheck,
    title: "Assessment History",
    description:
      "Organize assessment records so previous sessions can be reviewed and compared.",
  },
  {
    icon: LineChart,
    title: "Progress Tracking",
    description:
      "A planned analytics experience for viewing changes in recorded measurements over time.",
  },
  {
    icon: HeartPulse,
    title: "Exercise Support",
    description:
      "A planned recommendation experience intended to support guided flexibility routines.",
  },
  {
    icon: Users,
    title: "Professional Collaboration",
    description:
      "A role-based platform concept for users and physiotherapists to review relevant information.",
  },
  {
    icon: ShieldCheck,
    title: "Role-Based Access",
    description:
      "Separate account experiences are being developed for users, physiotherapists and administrators.",
  },
];

function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-600">
        {eyebrow}
      </p>

      <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        {title}
      </h2>

      <p className="mt-4 text-base leading-7 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function HeroDashboardPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[570px]">
      <div className="absolute -right-5 -top-5 h-32 w-32 rounded-full bg-cyan-200/50 blur-3xl" />
      <div className="absolute -bottom-6 -left-6 h-36 w-36 rounded-full bg-blue-300/40 blur-3xl" />

      <div className="sf-animate-soft-scale relative overflow-hidden rounded-2xl border border-white/70 bg-white p-4 shadow-2xl shadow-blue-900/10 sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-medium text-slate-400">
              SMARTFLEX PLATFORM
            </p>
            <h3 className="mt-1 text-lg font-bold text-slate-900">
              Monitoring Overview
            </h3>
          </div>

          <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
            Preview
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-blue-50 p-4">
            <Activity className="text-blue-600" size={21} />
            <p className="mt-4 text-xs text-slate-500">Monitoring</p>
            <p className="mt-1 font-semibold text-slate-800">Flex Sensor</p>
          </div>

          <div className="rounded-xl bg-cyan-50 p-4">
            <ClipboardCheck className="text-cyan-600" size={21} />
            <p className="mt-4 text-xs text-slate-500">Records</p>
            <p className="mt-1 font-semibold text-slate-800">Assessments</p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-100 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-800">
              Measurement overview
            </p>
            <LineChart size={18} className="text-blue-600" />
          </div>

          <div className="mt-5 flex h-28 items-end gap-2">
            {[35, 54, 43, 72, 58, 83, 66, 91, 72, 84, 62, 76].map(
              (height, index) => (
                <div
                  key={index}
                  className="flex-1 rounded-t-md bg-gradient-to-t from-blue-600 to-cyan-400"
                  style={{ height: `${height}%` }}
                />
              )
            )}
          </div>

          <div className="mt-3 flex justify-between text-[10px] text-slate-400">
            <span>Session view</span>
            <span>Illustrative data</span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm">
            <ShieldCheck size={19} />
          </span>

          <div>
            <p className="text-xs font-semibold text-slate-800">
              Role-based platform
            </p>
            <p className="text-[11px] text-slate-500">
              Designed for users and professionals
            </p>
          </div>
        </div>
      </div>

      <p className="relative mt-4 text-center text-xs text-slate-500">
        Illustrative interface preview — not live patient data.
      </p>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-white">
      <Navbar />

      <main>
        {/* HERO SECTION */}
        <section
          id="home"
          className="relative scroll-mt-20 bg-gradient-to-br from-blue-50 via-white to-cyan-50"
        >
          <div className="pointer-events-none absolute -right-20 top-10 h-72 w-72 rounded-full bg-cyan-200/30 blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-2 lg:gap-12 lg:px-10 lg:py-24">
            <div className="sf-animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-xs font-semibold text-blue-700 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-cyan-500" />
                Wearable technology · Flexibility monitoring
              </div>

              <h1 className="mt-7 max-w-xl text-4xl font-bold leading-[1.12] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
                Understand movement.
                <span className="mt-2 block text-blue-600">
                  Explore flexibility.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
                SmartFlex is an IoT-enabled wearable technology project
                exploring how flex sensor measurements can support
                flexibility monitoring and more organized assessment
                experiences.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/select-role"
                  className="sf-button group"
                >
                  Get Started
                  <ArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </Link>

                <a
                  href="#how-it-works"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50"
                >
                  Explore how it works
                  <ArrowUpRight size={17} />
                </a>
              </div>

              <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-500">
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={17} className="text-cyan-600" />
                  Wearable sensor prototype
                </span>

                <span className="flex items-center gap-2">
                  <CheckCircle2 size={17} className="text-cyan-600" />
                  Connected platform concept
                </span>
              </div>
            </div>

            <HeroDashboardPreview />
          </div>
        </section>

        {/* ABOUT SECTION */}
        <section
          id="about"
          className="scroll-mt-20 px-5 py-20 sm:px-8 sm:py-24 lg:px-10"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
            <div className="sf-animate-fade-up">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-600">
                About SmartFlex
              </p>

              <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
                Bringing wearable sensing and digital monitoring together.
              </h2>

              <p className="mt-6 leading-8 text-slate-600">
                Flexibility assessment can involve repeated measurements
                and careful observation. SmartFlex explores a connected
                approach using wearable flex sensors and a digital
                platform to organize measurement information.
              </p>

              <p className="mt-4 leading-8 text-slate-600">
                The project combines an ESP32-based hardware prototype
                with a web application concept designed around users,
                physiotherapists and administrators.
              </p>

              <div className="mt-8 grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <Waves className="text-blue-600" size={24} />
                  <p className="mt-3 font-semibold text-slate-900">
                    Sensor-based
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Wearable measurement approach
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <Monitor className="text-cyan-600" size={24} />
                  <p className="mt-3 font-semibold text-slate-900">
                    Digital-first
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Organized web platform
                  </p>
                </div>
              </div>
            </div>

            <div className="relative rounded-3xl bg-gradient-to-br from-blue-600 to-blue-800 p-7 text-white shadow-xl shadow-blue-900/15 sm:p-10">
              <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />

              <div className="relative">
                <span className="inline-flex rounded-xl bg-white/15 p-3">
                  <HeartPulse size={28} />
                </span>

               <h3
  className="mt-7 text-2xl font-bold leading-tight"
  style={{ color: "#ffffff" }}
>
  Designed around meaningful measurement.
</h3>

                <p className="mt-4 text-sm leading-7 text-blue-100">
                  Our goal is to explore how wearable sensor data can be
                  collected, organized and presented through a clear
                  digital experience.
                </p>

                <div className="mt-8 space-y-4">
                  {[
                    "Wearable flex sensor integration",
                    "ESP32-based data acquisition",
                    "Web-based monitoring experience",
                    "Role-oriented platform design",
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-3">
                      <CheckCircle2
                        size={19}
                        className="mt-0.5 shrink-0 text-cyan-300"
                      />
                      <span className="text-sm text-blue-50">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section
          id="how-it-works"
          className="scroll-mt-20 bg-slate-50 px-5 py-20 sm:px-8 sm:py-24 lg:px-10"
        >
          <div className="mx-auto max-w-7xl">
            <SectionHeading
              eyebrow="The workflow"
              title="How SmartFlex works"
              description="An overview of the proposed journey from wearable sensing to organized digital assessment."
            />

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => {
                const Icon = step.icon;

                return (
                  <article
                    key={step.number}
                    className="sf-card group p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
                        <Icon size={23} />
                      </span>

                      <span className="text-sm font-bold text-slate-300">
                        {step.number}
                      </span>
                    </div>

                    <h3 className="mt-6 text-lg font-bold text-slate-900">
                      {step.title}
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-slate-500">
                      {step.description}
                    </p>
                  </article>
                );
              })}
            </div>

            <p className="mt-7 text-center text-xs leading-6 text-slate-400">
              The complete data transmission and assessment workflow is
              under development.
            </p>
          </div>
        </section>

        {/* FEATURES */}
        <section
          id="features"
          className="scroll-mt-20 px-5 py-20 sm:px-8 sm:py-24 lg:px-10"
        >
          <div className="mx-auto max-w-7xl">
            <SectionHeading
              eyebrow="Platform capabilities"
              title="A connected experience for flexibility monitoring"
              description="SmartFlex is being developed with a set of tools intended to organize measurements and support assessment workflows."
            />

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, index) => {
                const Icon = feature.icon;

                return (
                  <article
                    key={feature.title}
                    className="sf-card group p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                    style={{ animationDelay: `${index * 70}ms` }}
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-all duration-200 group-hover:bg-cyan-50 group-hover:text-cyan-700">
                      <Icon size={23} />
                    </span>

                    <h3 className="mt-5 text-lg font-bold text-slate-900">
                      {feature.title}
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-slate-500">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* DASHBOARD PREVIEW */}
        <section className="bg-gradient-to-br from-blue-50 via-white to-cyan-50 px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-600">
                Digital experience
              </p>

              <h3 className="mt-7 text-2xl font-bold leading-tight text-white">
  Designed around meaningful measurement.
</h3>

              <p className="mt-5 leading-8 text-slate-600">
                The SmartFlex web platform is being developed to bring
                measurement views, assessment records and user-specific
                experiences into one organized interface.
              </p>

              <Link
                to="/select-role"
                className="sf-button mt-8"
              >
                Explore SmartFlex
                <ArrowRight size={18} />
              </Link>
            </div>

            <HeroDashboardPreview />
          </div>
        </section>

        {/* AUDIENCE */}
        <section className="px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
          <div className="mx-auto max-w-7xl">
            <SectionHeading
              eyebrow="One platform, different roles"
              title="Designed for a connected workflow"
              description="Different roles have different responsibilities within the SmartFlex platform."
            />

            <div className="grid gap-5 md:grid-cols-3">
              {[
                {
                  id: "user",
                  title: "Users",
                  description:
                    "A personal experience for reviewing their own measurements and assessment records.",
                  icon: Smartphone,
                },
                {
                  id: "physiotherapist",
                  title: "Physiotherapists",
                  description:
                    "A professional experience intended for reviewing assigned users and assessment information.",
                  icon: HeartPulse,
                },
                {
                  id: "admin",
                  title: "Administrators",
                  description:
                    "A management experience for overseeing platform accounts and configuration.",
                  icon: ShieldCheck,
                },
              ].map((role) => {
                const Icon = role.icon;

                return (
                  <Link
                    key={role.title}
                    to={`/login/${role.id}`}
                    className="sf-card p-7 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                      <Icon size={26} />
                    </span>

                    <h3 className="mt-5 text-xl font-bold text-slate-900">
                      {role.title}
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-slate-500">
                      {role.description}
                    </p>

                    <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-blue-700">
                      Sign in as {role.title === "Users" ? "User" : role.title === "Physiotherapists" ? "Physiotherapist" : "Admin"}
                      <ArrowRight size={16} />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        
        
        {/* CTA */}
        <section className="px-5 pb-20 sm:px-8 sm:pb-24 lg:px-10">
          <div
            className="mx-auto max-w-7xl overflow-hidden rounded-3xl px-6 py-14 text-center shadow-xl shadow-blue-900/15 sm:px-12 sm:py-16"
            style={{ backgroundColor: "#1D4ED8" }}
          >
            <div className="mx-auto max-w-2xl">
              <p
                className="text-sm font-bold uppercase tracking-[0.18em]"
                style={{ color: "#A5F3FC" }}
              >
                Get started
              </p>

              <h2
                className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl"
                style={{ color: "#FFFFFF" }}
              >
                Explore the SmartFlex experience.
              </h2>

              <p
                className="mt-5 text-sm leading-7 sm:text-base"
                style={{ color: "#DBEAFE" }}
              >
                Choose your account type and explore the platform as it
                continues to develop.
              </p>

              <Link
                to="/select-role"
                className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm font-bold transition-all hover:-translate-y-0.5"
                style={{
                  backgroundColor: "#FFFFFF",
                  color: "#1D4ED8",
                }}
              >
                Get Started
                <ArrowRight size={18} style={{ color: "#1D4ED8" }} />
              </Link>
            </div>
          </div>
        </section>
              </main>

      <Footer />
    </div>
  );
}