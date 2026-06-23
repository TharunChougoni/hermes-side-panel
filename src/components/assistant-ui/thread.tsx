import {
  ComposerAddAttachment,
  ComposerAttachments,
  UserMessageAttachments,
} from "@/components/assistant-ui/attachment";
import { MarkdownText } from "@/components/assistant-ui/markdown-text";
import {
  Reasoning,
  ReasoningContent,
  ReasoningRoot,
  ReasoningText,
  ReasoningTrigger,
} from "@/components/assistant-ui/reasoning";
import {
  ToolGroupContent,
  ToolGroupRoot,
  ToolGroupTrigger,
} from "@/components/assistant-ui/tool-group";
import { ToolFallback } from "@/components/assistant-ui/tool-fallback";
import { TooltipIconButton } from "@/components/assistant-ui/tooltip-icon-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ActionBarMorePrimitive,
  ActionBarPrimitive,
  AuiIf,
  BranchPickerPrimitive,
  ComposerPrimitive,
  ErrorPrimitive,
  groupPartByType,
  MessagePrimitive,
  SuggestionPrimitive,
  ThreadPrimitive,
  useAuiState,
} from "@assistant-ui/react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  DownloadIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RefreshCwIcon,
  SquareIcon,
  PlusIcon,
  XIcon,
  UploadIcon,
  CloudIcon,
  BookOpenIcon,
  GraduationCapIcon,
  ImageIcon,
  PenToolIcon,
  CompassIcon,
  MusicIcon,
  SparklesIcon,
  ThumbsUpIcon,
  ThumbsDownIcon,
  Volume2Icon,
  VolumeXIcon,
} from "lucide-react";
import { type FC, useState } from "react";

export const Thread: FC = () => {
  return (
    <ThreadPrimitive.Root
      className="aui-root aui-thread-root bg-transparent @container flex h-full flex-col"
      style={{
        ["--thread-max-width" as string]: "44rem",
        ["--composer-radius" as string]: "24px",
        ["--composer-padding" as string]: "10px",
      }}
    >
      <ThreadPrimitive.Viewport
        turnAnchor="top"
        data-slot="aui_thread-viewport"
        className="relative flex flex-1 flex-col overflow-x-auto overflow-y-scroll scroll-smooth"
      >
        {/* Subtle space themed background starfield */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.03] select-none font-mono text-[11px] leading-[1.6] p-6 overflow-hidden z-0 whitespace-pre">
          {`*      .           .    *     .      *          .         .    *      .
     .         +             .      .        .         +             .
 .      *         .      .      +        .      *         .      .      +
   +          .       *       .            +          .       *       .
      .   *        .         .    *           .   *        .         .    *
*      .           .    *     .      *          .         .    *      .
     .         +             .      .        .         +             .
 .      *         .      .      +        .      *         .      .      +
   +          .       *       .            +          .       *       .
      .   *        .         .    *           .   *        .         .    *
*      .           .    *     .      *          .         .    *      .
     .         +             .      .        .         +             .
 .      *         .      .      +        .      *         .      .      +
   +          .       *       .            +          .       *       .
      .   *        .         .    *           .   *        .         .    *`}
        </div>
        <div className="mx-auto flex w-full max-w-(--thread-max-width) flex-1 flex-col px-4 pt-4 z-10 relative">
          <AuiIf condition={(s) => s.thread.isEmpty}>
            <ThreadWelcome />
          </AuiIf>

          <div
            data-slot="aui_message-group"
            className="mb-10 flex flex-col gap-y-8 empty:hidden"
          >
            <ThreadPrimitive.Messages>
              {() => <ThreadMessage />}
            </ThreadPrimitive.Messages>
          </div>

          <AuiIf condition={(s) => !s.thread.isEmpty}>
            <ThreadPrimitive.ViewportFooter className="aui-thread-viewport-footer bg-transparent sticky bottom-0 mt-auto flex flex-col gap-4 overflow-visible rounded-t-(--composer-radius) pb-4 md:pb-6">
              <ThreadScrollToBottom />
              <Composer />
            </ThreadPrimitive.ViewportFooter>
          </AuiIf>
        </div>
      </ThreadPrimitive.Viewport>
    </ThreadPrimitive.Root>
  );
};

const ThreadMessage: FC = () => {
  const role = useAuiState((s) => s.message.role);
  const isEditing = useAuiState((s) => s.message.composer.isEditing);

  if (isEditing) return <EditComposer />;
  if (role === "user") return <UserMessage />;
  return <AssistantMessage />;
};

const ThreadScrollToBottom: FC = () => {
  return (
    <ThreadPrimitive.ScrollToBottom render={<TooltipIconButton tooltip="Scroll to bottom" variant="outline" className="aui-thread-scroll-to-bottom border-white/10 bg-white/5 backdrop-blur-md hover:bg-white/10 absolute -top-12 z-10 self-center rounded-full p-4 disabled:invisible transition-all duration-200" />}><ArrowDownIcon /></ThreadPrimitive.ScrollToBottom>
  );
};

const SpaceAsciiArt: FC = () => {
  return (
    <pre className="text-indigo-400/35 dark:text-indigo-300/25 font-mono text-[9px] sm:text-[11px] leading-none select-none mb-2 mt-4 max-w-full text-center whitespace-pre animate-pulse duration-3000">
{`        !
        |
       / \\
      /   \\
     /     \\
    |   A   |
    |   M   |
    |   O   |
    |   S   |
   /|   !   |\\
  / |   *   | \\
 /  |   *   |  \\
|  / \\     / \\  |
| /   \\___/   \\ |
|/             \\|
   /    |    \\
  /     |     \\
       / \\`}
    </pre>
  );
};

const ThreadWelcome: FC = () => {
  return (
    <div className="aui-thread-welcome-root my-auto flex grow flex-col items-center justify-center max-w-2xl mx-auto w-full py-12 gap-8 text-center z-10">
      <div className="flex flex-col items-center gap-1">
        <SpaceAsciiArt />
        <div className="space-y-2">
          <h1 className="fade-in slide-in-from-bottom-1 animate-in fill-mode-both text-3xl font-semibold tracking-tight duration-200">
            Let's jump in
          </h1>
          <p className="fade-in slide-in-from-bottom-1 animate-in fill-mode-both text-slate-400 text-lg delay-75 duration-200">
            How can I help you today?
          </p>
        </div>
      </div>

      <div className="w-full">
        <Composer />
      </div>

      <ThreadSuggestions />
    </div>
  );
};

const ThreadSuggestions: FC = () => {
  return (
    <div className="aui-thread-welcome-suggestions grid w-full gap-2 pb-4 @md:grid-cols-2">
      <ThreadPrimitive.Suggestions>
        {() => <ThreadSuggestionItem />}
      </ThreadPrimitive.Suggestions>
    </div>
  );
};

const ThreadSuggestionItem: FC = () => {
  return (
    <div className="aui-thread-welcome-suggestion-display fade-in slide-in-from-bottom-2 animate-in fill-mode-both duration-200 nth-[n+3]:hidden @md:nth-[n+3]:block">
      <SuggestionPrimitive.Trigger send render={<Button variant="ghost" className="aui-thread-welcome-suggestion bg-white/[0.02] border-white/5 hover:bg-white/[0.08] hover:border-white/10 h-auto w-full flex-wrap items-start justify-start gap-1 rounded-3xl border px-4 py-3 text-start text-sm transition-all duration-200 @md:flex-col" />}><SuggestionPrimitive.Title className="aui-thread-welcome-suggestion-text-1 font-medium" /><SuggestionPrimitive.Description className="aui-thread-welcome-suggestion-text-2 text-muted-foreground empty:hidden" /></SuggestionPrimitive.Trigger>
    </div>
  );
};

const Composer: FC = () => {
  return (
    <ComposerPrimitive.Root className="aui-composer-root relative flex w-full flex-col gap-2">
      {/* File previews rendered ABOVE the search bar */}
      <div className="w-full flex flex-wrap gap-2 px-4 pb-1 empty:hidden justify-start">
        <ComposerAttachments />
      </div>

      <ComposerPrimitive.AttachmentDropzone render={<div data-slot="aui_composer-shell" className="bg-black/35 backdrop-blur-xl border-white/10 hover:border-white/15 focus-within:border-indigo-500/40 focus-within:ring-indigo-500/10 focus-within:bg-black/45 data-[dragging=true]:border-indigo-500 data-[dragging=true]:bg-indigo-950/20 flex w-full items-center rounded-full border p-1.5 transition-all duration-300 focus-within:ring-4 data-[dragging=true]:border-dashed shadow-2xl" />}>
        <div className="flex items-center gap-3 w-full pl-1.5 pr-3.5">
          {/* Attach files button directly inside the pill on the left! */}
          <ComposerPrimitive.AddAttachment render={<TooltipIconButton tooltip="Attach files" side="bottom" variant="ghost" size="icon" className="flex items-center justify-center size-8 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-all duration-200 shrink-0" aria-label="Attach files" />}>
            <PlusIcon size={18} />
          </ComposerPrimitive.AddAttachment>
          
          {/* Text input */}
          <ComposerPrimitive.Input
            placeholder="Ask Amos..."
            className="aui-composer-input placeholder:text-white/45 text-slate-100 max-h-32 min-h-10 w-full resize-none bg-transparent py-2.5 text-sm outline-none"
            rows={1}
            autoFocus
            aria-label="Message input"
          />
          
          {/* Right utilities */}
          <div className="flex items-center gap-3 shrink-0 select-none">
            {/* Model Badge */}
            <div className="flex items-center gap-1.5 text-xs text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/15 border border-indigo-500/20 px-3 py-1 rounded-full cursor-pointer transition-all">
              <SparklesIcon size={11} className="text-indigo-400 animate-pulse" />
              <span className="model-selector-text font-medium">Amos-1</span>
            </div>
            
            {/* Send button wrapper */}
            <ComposerAction />
          </div>
        </div>
      </ComposerPrimitive.AttachmentDropzone>
    </ComposerPrimitive.Root>
  );
};

const ComposerAction: FC = () => {
  return (
    <div className="aui-composer-action-wrapper relative flex items-center justify-center">
      <AuiIf condition={(s) => !s.thread.isRunning}>
        <ComposerPrimitive.Send render={<TooltipIconButton tooltip="Send message" side="bottom" type="button" variant="default" size="icon" className="aui-composer-send size-8 rounded-full bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white border-none transition-all duration-200 flex items-center justify-center" aria-label="Send message" />}><ArrowUpIcon className="aui-composer-send-icon size-4" /></ComposerPrimitive.Send>
      </AuiIf>
      <AuiIf condition={(s) => s.thread.isRunning}>
        <ComposerPrimitive.Cancel render={<Button type="button" variant="default" size="icon" className="aui-composer-cancel size-8 rounded-full bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white border-none transition-all duration-200 flex items-center justify-center" aria-label="Stop generating" />}><SquareIcon className="aui-composer-cancel-icon size-3 fill-current" /></ComposerPrimitive.Cancel>
      </AuiIf>
    </div>
  );
};

const MessageError: FC = () => {
  return (
    <MessagePrimitive.Error>
      <ErrorPrimitive.Root className="aui-message-error-root border-red-500/30 bg-red-950/20 text-red-200 mt-2 rounded-xl border p-4.5 text-sm backdrop-blur-md shadow-lg shadow-red-950/10 flex flex-col gap-1">
        <ErrorPrimitive.Message className="aui-message-error-message line-clamp-2" />
      </ErrorPrimitive.Root>
    </MessagePrimitive.Error>
  );
};

const AssistantMessage: FC = () => {
  // reserves space for action bar and compensates with `-mb` for consistent msg spacing
  // keeps hovered action bar from shifting layout (autohide doesn't support absolute positioning well)
  // for pt-[n] use -mb-[n + 6] & min-h-[n + 6] to preserve compensation
  const ACTION_BAR_PT = "pt-1.5";
  const ACTION_BAR_HEIGHT = `-mb-7.5 min-h-7.5 ${ACTION_BAR_PT}`;

  return (
    <MessagePrimitive.Root
      data-slot="aui_assistant-message-root"
      data-role="assistant"
      className="fade-in slide-in-from-bottom-1 animate-in relative duration-150"
    >
      <div
        data-slot="aui_assistant-message-content"
        // [contain-intrinsic-size:auto_24px] fixes issue #4104, don't change without checking for regressions
        className="text-foreground max-w-[90%] md:max-w-[85%] bg-white/[0.03] border border-white/5 rounded-3xl px-5 py-4 shadow-lg shadow-black/10 hover:bg-white/[0.04] transition-all duration-200 leading-relaxed wrap-break-word [contain-intrinsic-size:auto_24px] [content-visibility:auto]"
      >
        <MessagePrimitive.GroupedParts
          groupBy={groupPartByType({
            reasoning: ["group-chainOfThought", "group-reasoning"],
            "tool-call": ["group-chainOfThought", "group-tool"],
            "standalone-tool-call": [],
          })}
        >
          {({ part, children }) => {
            switch (part.type) {
              case "group-chainOfThought":
                return <div data-slot="aui_chain-of-thought" className="mb-4">{children}</div>;
              case "group-reasoning": {
                const running = part.status.type === "running";
                return (
                  <ReasoningRoot defaultOpen={running}>
                    <ReasoningTrigger active={running} />
                    <ReasoningContent aria-busy={running}>
                      <ReasoningText>{children}</ReasoningText>
                    </ReasoningContent>
                  </ReasoningRoot>
                );
              }
              case "group-tool":
                return (
                  <ToolGroupRoot>
                    <ToolGroupTrigger
                      count={part.indices.length}
                      active={part.status.type === "running"}
                    />
                    <ToolGroupContent>{children}</ToolGroupContent>
                  </ToolGroupRoot>
                );
              case "text":
                return <MarkdownText />;
              case "reasoning":
                return <Reasoning {...part} />;
              case "tool-call":
                return part.toolUI ?? <ToolFallback {...part} />;
              case "indicator":
                return (
                  <span
                    data-slot="aui_assistant-message-indicator"
                    className="animate-pulse font-sans"
                    aria-label="Assistant is working"
                  >
                    {"●"}
                  </span>
                );
              default:
                return null;
            }
          }}
        </MessagePrimitive.GroupedParts>
        <MessageError />
      </div>

      <div
        data-slot="aui_assistant-message-footer"
        className={cn("ms-2 flex items-center", ACTION_BAR_HEIGHT)}
      >
        <BranchPicker />
        <AssistantActionBar />
      </div>
    </MessagePrimitive.Root>
  );
};

const AssistantActionBar: FC = () => {
  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      autohide="not-last"
      className="aui-assistant-action-bar-root text-muted-foreground col-start-3 row-start-2 -ms-1 flex gap-1"
    >
      <ActionBarPrimitive.Speak render={<TooltipIconButton tooltip="Read aloud" />}>
        <Volume2Icon />
      </ActionBarPrimitive.Speak>
      <ActionBarPrimitive.StopSpeaking render={<TooltipIconButton tooltip="Stop reading" />}>
        <VolumeXIcon />
      </ActionBarPrimitive.StopSpeaking>
      <ActionBarPrimitive.Copy render={<TooltipIconButton tooltip="Copy" />}><AuiIf condition={(s) => s.message.isCopied}>
                      <CheckIcon />
                    </AuiIf><AuiIf condition={(s) => !s.message.isCopied}>
                      <CopyIcon />
                    </AuiIf></ActionBarPrimitive.Copy>
      <ActionBarPrimitive.Reload render={<TooltipIconButton tooltip="Refresh" />}><RefreshCwIcon /></ActionBarPrimitive.Reload>
      <ActionBarPrimitive.FeedbackPositive render={<TooltipIconButton tooltip="Thumbs up" />}>
        <ThumbsUpIcon />
      </ActionBarPrimitive.FeedbackPositive>
      <ActionBarPrimitive.FeedbackNegative render={<TooltipIconButton tooltip="Thumbs down" />}>
        <ThumbsDownIcon />
      </ActionBarPrimitive.FeedbackNegative>
      <ActionBarMorePrimitive.Root>
        <ActionBarMorePrimitive.Trigger render={<TooltipIconButton tooltip="More" className="data-[state=open]:bg-accent" />}><MoreHorizontalIcon /></ActionBarMorePrimitive.Trigger>
        <ActionBarMorePrimitive.Content
          side="bottom"
          align="start"
          className="aui-action-bar-more-content bg-popover text-popover-foreground z-50 min-w-32 overflow-hidden rounded-md border p-1 shadow-md"
        >
          <ActionBarPrimitive.ExportMarkdown render={<ActionBarMorePrimitive.Item className="aui-action-bar-more-item hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none" />}><DownloadIcon className="size-4" />Export as Markdown
                              </ActionBarPrimitive.ExportMarkdown>
        </ActionBarMorePrimitive.Content>
      </ActionBarMorePrimitive.Root>
    </ActionBarPrimitive.Root>
  );
};

const UserMessage: FC = () => {
  return (
    <MessagePrimitive.Root
      data-slot="aui_user-message-root"
      className="fade-in slide-in-from-bottom-1 animate-in grid auto-rows-auto grid-cols-[minmax(72px,1fr)_auto] content-start gap-y-2 px-2 duration-150 [contain-intrinsic-size:auto_60px] [content-visibility:auto] [&:where(>*)]:col-start-2"
      data-role="user"
    >
      <UserMessageAttachments />

      <div className="aui-user-message-content-wrapper relative col-start-2 min-w-0 max-w-[85%] ms-auto mr-2">
        <div className="aui-user-message-content peer bg-indigo-950/65 backdrop-blur-md border border-indigo-500/35 text-indigo-100 rounded-[20px] px-5 py-2.5 wrap-break-word empty:hidden hover:bg-indigo-950/80 transition-all duration-200 shadow-[0_4px_16px_rgba(0,0,0,0.15)] flex items-center justify-center text-center w-fit ms-auto [&_p]:m-0 [&_p]:text-center">
          <MessagePrimitive.Parts />
        </div>
        <div className="aui-user-action-bar-wrapper absolute start-0 top-1/2 -translate-x-full -translate-y-1/2 pe-2 peer-empty:hidden rtl:translate-x-full">
          <UserActionBar />
        </div>
      </div>

      <BranchPicker
        data-slot="aui_user-branch-picker"
        className="col-span-full col-start-1 row-start-3 -me-1 justify-end"
      />
    </MessagePrimitive.Root>
  );
};

const UserActionBar: FC = () => {
  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      autohide="not-last"
      className="aui-user-action-bar-root flex flex-col items-end"
    >
      <ActionBarPrimitive.Edit render={<TooltipIconButton tooltip="Edit" className="aui-user-action-edit p-4" />}><PencilIcon /></ActionBarPrimitive.Edit>
    </ActionBarPrimitive.Root>
  );
};

const EditComposer: FC = () => {
  return (
    <MessagePrimitive.Root
      data-slot="aui_edit-composer-wrapper"
      className="flex flex-col px-2"
    >
      <ComposerPrimitive.Root className="aui-edit-composer-root bg-black/40 backdrop-blur-xl border border-white/10 ms-auto flex w-full max-w-[85%] flex-col rounded-3xl p-1 focus-within:border-indigo-500/40 transition-all duration-200">
        <ComposerPrimitive.Input
          className="aui-edit-composer-input text-foreground min-h-14 w-full resize-none bg-transparent p-4 text-sm outline-none"
          autoFocus
        />
        <div className="aui-edit-composer-footer mx-3 mb-3 flex items-center gap-2 self-end">
          <ComposerPrimitive.Cancel render={<Button variant="ghost" size="sm" />}>Cancel
          </ComposerPrimitive.Cancel>
          <ComposerPrimitive.Send render={<Button size="sm" />}>Update</ComposerPrimitive.Send>
        </div>
      </ComposerPrimitive.Root>
    </MessagePrimitive.Root>
  );
};

const BranchPicker: FC<BranchPickerPrimitive.Root.Props> = ({
  className,
  ...rest
}) => {
  return (
    <BranchPickerPrimitive.Root
      hideWhenSingleBranch
      className={cn(
        "aui-branch-picker-root text-muted-foreground -ms-2 me-2 inline-flex items-center text-xs",
        className,
      )}
      {...rest}
    >
      <BranchPickerPrimitive.Previous render={<TooltipIconButton tooltip="Previous" />}><ChevronLeftIcon /></BranchPickerPrimitive.Previous>
      <span className="aui-branch-picker-state font-medium">
        <BranchPickerPrimitive.Number /> / <BranchPickerPrimitive.Count />
      </span>
      <BranchPickerPrimitive.Next render={<TooltipIconButton tooltip="Next" />}><ChevronRightIcon /></BranchPickerPrimitive.Next>
    </BranchPickerPrimitive.Root>
  );
};
