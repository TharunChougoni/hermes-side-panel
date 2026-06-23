"use client";

import { type PropsWithChildren, useEffect, useState, type FC } from "react";
import { 
  XIcon, 
  PlusIcon, 
  FileText,
  FileCode, 
  FileAudio, 
  FileVideo, 
  FileSpreadsheet, 
  FileArchive, 
  FileImage, 
  File 
} from "lucide-react";
import {
  AttachmentPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
  useAuiState,
  useAui,
} from "@assistant-ui/react";
import { useShallow } from "zustand/shallow";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TooltipIconButton } from "@/components/assistant-ui/tooltip-icon-button";
import { cn } from "@/lib/utils";

const useFileSrc = (file: File | undefined) => {
  const [src, setSrc] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!file) {
      setSrc(undefined);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setSrc(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  return src;
};

const useAttachmentSrc = () => {
  const { file, src } = useAuiState(
    useShallow((s): { file?: File; src?: string } => {
      if (s.attachment.type !== "image") return {};
      if (s.attachment.file) return { file: s.attachment.file };
      const src = s.attachment.content?.filter((c) => c.type === "image")[0]
        ?.image;
      if (!src) return {};
      return { src };
    }),
  );

  return useFileSrc(file) ?? src;
};

type AttachmentPreviewProps = {
  src: string;
};

const AttachmentPreview: FC<AttachmentPreviewProps> = ({ src }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  return (
    <img
      src={src}
      alt="Attachment preview"
      className={cn(
        "block h-auto max-h-[80vh] w-auto max-w-full object-contain",
        isLoaded
          ? "aui-attachment-preview-image-loaded"
          : "aui-attachment-preview-image-loading invisible",
      )}
      onLoad={() => setIsLoaded(true)}
    />
  );
};

const AttachmentPreviewDialog: FC<PropsWithChildren> = ({ children }) => {
  const src = useAttachmentSrc();

  if (!src) return children;

  return (
    <Dialog>
      <DialogTrigger
        className="aui-attachment-preview-trigger hover:bg-accent/50 cursor-pointer transition-colors"
      >
        {children}
      </DialogTrigger>
      <DialogContent className="aui-attachment-preview-dialog-content [&>button]:bg-foreground/60 [&_svg]:text-background [&>button]:hover:[&_svg]:text-destructive p-2 sm:max-w-3xl [&>button]:rounded-full [&>button]:p-1 [&>button]:opacity-100 [&>button]:ring-0!">
        <DialogTitle className="aui-sr-only sr-only">
          Image Attachment Preview
        </DialogTitle>
        <div className="aui-attachment-preview bg-background relative mx-auto flex max-h-[80dvh] w-full items-center justify-center overflow-hidden">
          <AttachmentPreview src={src} />
        </div>
      </DialogContent>
    </Dialog>
  );
};

const getFileIcon = (name: string | undefined, contentType: string | undefined) => {
  const lowercaseName = name?.toLowerCase() || "";
  const lowercaseType = contentType?.toLowerCase() || "";

  if (lowercaseType.startsWith("image/") || lowercaseName.match(/\.(png|jpe?g|gif|webp|svg|bmp)$/)) {
    return <FileImage className="aui-attachment-tile-fallback-icon text-indigo-400 size-8" />;
  }
  if (lowercaseType.startsWith("audio/") || lowercaseName.match(/\.(mp3|wav|ogg|m4a|flac|aac)$/)) {
    return <FileAudio className="aui-attachment-tile-fallback-icon text-pink-400 size-8" />;
  }
  if (lowercaseType.startsWith("video/") || lowercaseName.match(/\.(mp4|mkv|avi|mov|webm|flv)$/)) {
    return <FileVideo className="aui-attachment-tile-fallback-icon text-rose-400 size-8" />;
  }
  if (
    lowercaseType.includes("javascript") ||
    lowercaseType.includes("typescript") ||
    lowercaseType.includes("json") ||
    lowercaseType.includes("xml") ||
    lowercaseType.includes("html") ||
    lowercaseType.includes("css") ||
    lowercaseName.match(/\.(js|ts|jsx|tsx|json|html|css|py|cpp|c|h|rs|go|sh|bat|md|yaml|yml)$/)
  ) {
    return <FileCode className="aui-attachment-tile-fallback-icon text-emerald-400 size-8" />;
  }
  if (lowercaseType.includes("spreadsheet") || lowercaseType.includes("csv") || lowercaseType.includes("excel") || lowercaseName.match(/\.(xlsx?|csv|ods)$/)) {
    return <FileSpreadsheet className="aui-attachment-tile-fallback-icon text-green-400 size-8" />;
  }
  if (lowercaseType.includes("zip") || lowercaseType.includes("compressed") || lowercaseType.includes("tar") || lowercaseName.match(/\.(zip|rar|7z|tar|gz|bz2)$/)) {
    return <FileArchive className="aui-attachment-tile-fallback-icon text-amber-400 size-8" />;
  }
  if (lowercaseType.includes("pdf") || lowercaseName.endsWith(".pdf")) {
    return <FileText className="aui-attachment-tile-fallback-icon text-red-400 size-8" />;
  }

  // Fallback default doc/text icons
  if (lowercaseName.match(/\.(txt|doc|docx|rtf|odt)$/) || lowercaseType.startsWith("text/")) {
    return <FileText className="aui-attachment-tile-fallback-icon text-slate-300 size-8" />;
  }

  return <File className="aui-attachment-tile-fallback-icon text-slate-400 size-8" />;
};

const AttachmentThumb: FC = () => {
  const src = useAttachmentSrc();
  const name = useAuiState((s) => s.attachment.name);
  const contentType = useAuiState((s) => s.attachment.contentType);

  if (src) {
    return (
      <img
        src={src}
        alt="Attachment preview"
        className="aui-attachment-tile-image h-full w-full object-cover"
      />
    );
  }

  return (
    <div className="flex items-center justify-center bg-black/30 h-full w-full">
      {getFileIcon(name, contentType)}
    </div>
  );
};

const AttachmentUI: FC = () => {
  const aui = useAui();
  const isComposer = aui.attachment.source !== "message";

  const isImage = useAuiState((s) => s.attachment.type === "image");
  const typeLabel = useAuiState((s) => {
    const type = s.attachment.type;
    switch (type) {
      case "image":
        return "Image";
      case "document":
        return "Document";
      case "file":
        return "File";
      default:
        return type;
    }
  });

  return (
    <Tooltip>
      <AttachmentPrimitive.Root
        className={cn(
          "aui-attachment-root relative",
          isImage && "aui-attachment-root-composer only:*:first:size-24",
        )}
      >
        <AttachmentPreviewDialog>
          <TooltipTrigger render={<div className="aui-attachment-tile bg-muted size-14 cursor-pointer overflow-hidden rounded-[calc(var(--composer-radius)-var(--composer-padding))] border transition-opacity hover:opacity-75" role="button" tabIndex={0} aria-label={`${typeLabel} attachment`} />}><AttachmentThumb /></TooltipTrigger>
        </AttachmentPreviewDialog>
        {isComposer && <AttachmentRemove />}
      </AttachmentPrimitive.Root>
      <TooltipContent side="top">
        <AttachmentPrimitive.Name />
      </TooltipContent>
    </Tooltip>
  );
};

const AttachmentRemove: FC = () => {
  return (
    <AttachmentPrimitive.Remove render={<TooltipIconButton tooltip="Remove file" className="aui-attachment-tile-remove text-muted-foreground hover:[&_svg]:text-destructive absolute end-1.5 top-1.5 size-3.5 rounded-full bg-white opacity-100 shadow-sm hover:bg-white! [&_svg]:text-black" side="top" />}><XIcon className="aui-attachment-remove-icon size-3 dark:stroke-[2.5px]" /></AttachmentPrimitive.Remove>
  );
};

export const UserMessageAttachments: FC = () => {
  return (
    <div className="aui-user-message-attachments-end col-span-full col-start-1 row-start-1 flex w-full flex-row justify-end gap-2">
      <MessagePrimitive.Attachments>
        {() => <AttachmentUI />}
      </MessagePrimitive.Attachments>
    </div>
  );
};

export const ComposerAttachments: FC = () => {
  return (
    <div className="aui-composer-attachments flex w-full flex-row items-center gap-2 overflow-x-auto empty:hidden">
      <ComposerPrimitive.Attachments>
        {() => <AttachmentUI />}
      </ComposerPrimitive.Attachments>
    </div>
  );
};

export const ComposerAddAttachment: FC = () => {
  return (
    <ComposerPrimitive.AddAttachment render={<TooltipIconButton tooltip="Add Attachment" side="bottom" variant="ghost" size="icon" className="aui-composer-add-attachment hover:bg-muted-foreground/15 dark:border-muted-foreground/15 dark:hover:bg-muted-foreground/30 size-8 rounded-full p-1 text-xs font-semibold" aria-label="Add Attachment" />}><PlusIcon className="aui-attachment-add-icon size-5 stroke-[1.5px]" /></ComposerPrimitive.AddAttachment>
  );
};
