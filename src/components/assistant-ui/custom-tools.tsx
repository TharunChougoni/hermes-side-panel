"use client";

import { makeAssistantToolUI } from "@assistant-ui/react";
import { 
  CloudSunIcon, 
  ThermometerIcon, 
  DropletsIcon, 
  PlayIcon,
  WindIcon, 
  CalculatorIcon, 
  TerminalIcon, 
  CheckCircle2Icon, 
  Loader2Icon
} from "lucide-react";

interface WeatherArgs {
  city?: string;
}

interface WeatherResult {
  temperature: number;
  humidity: number;
  wind_speed: number;
  condition: string;
}

interface MathArgs {
  expression?: string;
}

interface MathResult {
  value: number;
}

interface CodeArgs {
  language?: string;
  code?: string;
}

interface CodeResult {
  exit_code: number;
  stdout?: string;
  stderr?: string;
}

// 1. Weather Tool UI
export const WeatherToolUI = makeAssistantToolUI<WeatherArgs, WeatherResult>({
  toolName: "get_weather",
  render: ({ args, result, status }) => {
    const city = args.city || "Unknown Location";
    const isRunning = status.type === "running";
    
    return (
      <div className="my-3 w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-md shadow-lg transition-all hover:bg-white/[0.05]">
        <div className="flex items-center justify-between border-b border-white/5 pb-2">
          <div className="flex items-center gap-2">
            <CloudSunIcon className="size-5 text-indigo-400" />
            <span className="font-semibold text-sm text-slate-200">Weather Forecast</span>
          </div>
          <span className="text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 rounded-full font-medium">
            {city}
          </span>
        </div>

        {isRunning && (
          <div className="flex items-center justify-center py-6 gap-2 text-sm text-slate-400">
            <Loader2Icon className="size-4 animate-spin text-indigo-400" />
            <span>Retrieving weather data...</span>
          </div>
        )}

        {status.type === "complete" && result && (
          <div className="mt-3 grid grid-cols-3 gap-2 text-center fade-in duration-200">
            <div className="rounded-xl bg-white/[0.02] border border-white/5 p-2.5 flex flex-col items-center">
              <ThermometerIcon className="size-4 text-orange-400 mb-1" />
              <span className="text-xs text-slate-400">Temp</span>
              <span className="text-sm font-bold text-slate-100">{result.temperature}°C</span>
            </div>
            <div className="rounded-xl bg-white/[0.02] border border-white/5 p-2.5 flex flex-col items-center">
              <DropletsIcon className="size-4 text-blue-400 mb-1" />
              <span className="text-xs text-slate-400">Humidity</span>
              <span className="text-sm font-bold text-slate-100">{result.humidity}%</span>
            </div>
            <div className="rounded-xl bg-white/[0.02] border border-white/5 p-2.5 flex flex-col items-center">
              <WindIcon className="size-4 text-teal-400 mb-1" />
              <span className="text-xs text-slate-400">Wind</span>
              <span className="text-sm font-bold text-slate-100">{result.wind_speed} km/h</span>
            </div>
            <div className="col-span-3 mt-1 text-xs text-slate-400 border-t border-white/5 pt-2 italic text-left pl-1">
              Condition: <span className="text-slate-200 font-medium">{result.condition}</span>
            </div>
          </div>
        )}
      </div>
    );
  },
});

// 2. Math Evaluation Tool UI
export const MathToolUI = makeAssistantToolUI<MathArgs, MathResult>({
  toolName: "evaluate_math",
  render: ({ args, result, status }) => {
    const expr = args.expression || "";
    const isRunning = status.type === "running";

    return (
      <div className="my-3 w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-md shadow-lg transition-all hover:bg-white/[0.05]">
        <div className="flex items-center gap-2 border-b border-white/5 pb-2">
          <CalculatorIcon className="size-5 text-indigo-400" />
          <span className="font-semibold text-sm text-slate-200">Calculator</span>
        </div>

        {isRunning && (
          <div className="flex items-center justify-center py-4 gap-2 text-sm text-slate-400">
            <Loader2Icon className="size-4 animate-spin text-indigo-400" />
            <span>Calculating...</span>
          </div>
        )}

        {status.type === "complete" && result && (
          <div className="mt-3 space-y-2 fade-in duration-200">
            <div className="text-xs text-slate-400">Expression:</div>
            <div className="font-mono bg-black/30 border border-white/5 rounded-lg px-3 py-1.5 text-xs text-slate-300">
              {expr}
            </div>
            <div className="text-xs text-slate-400 pt-1">Result:</div>
            <div className="text-lg font-bold text-indigo-300 border-l-2 border-indigo-500 pl-3.5 my-1">
              {result.value}
            </div>
          </div>
        )}
      </div>
    );
  },
});

// 3. Code Execution Tool UI
export const CodeToolUI = makeAssistantToolUI<CodeArgs, CodeResult>({
  toolName: "execute_code",
  render: ({ args, result, status }) => {
    const code = args.code || "";
    const lang = args.language || "python";
    const isRunning = status.type === "running";

    return (
      <div className="my-3 w-full rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden backdrop-blur-md shadow-lg">
        <div className="flex items-center justify-between bg-white/[0.02] border-b border-white/5 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <TerminalIcon className="size-4.5 text-emerald-400" />
            <span className="font-semibold text-sm text-slate-200">Code Execution Sandbox</span>
          </div>
          <span className="text-xs font-mono uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded">
            {lang}
          </span>
        </div>

        <div className="p-4 space-y-3">
          <div className="relative">
            <pre className="text-xs font-mono bg-black/45 border border-white/5 rounded-lg p-3 overflow-x-auto text-slate-300 max-h-32">
              <code>{code}</code>
            </pre>
          </div>

          {isRunning && (
            <div className="flex items-center gap-2 text-xs text-slate-400 pl-1 py-1">
              <Loader2Icon className="size-3.5 animate-spin text-emerald-400" />
              <span>Running code in sandbox environment...</span>
            </div>
          )}

          {status.type === "complete" && result && (
            <div className="space-y-1.5 fade-in duration-200">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Console Output</span>
                <span className="flex items-center gap-1 text-emerald-400 border-none bg-transparent p-0">
                  <CheckCircle2Icon className="size-3" />
                  Exit Code: {result.exit_code}
                </span>
              </div>
              <pre className="text-xs font-mono bg-emerald-950/20 border border-emerald-500/15 rounded-lg p-3 text-emerald-300 overflow-x-auto max-h-40 whitespace-pre-wrap">
                {result.stdout || result.stderr || "(no output)"}
              </pre>
            </div>
          )}
        </div>
      </div>
    );
  },
});
