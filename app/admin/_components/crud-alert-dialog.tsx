'use client';

import { useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, CircleAlert, TriangleAlert } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { ActionResult } from '../feedback';

export function FeedbackAlertDialog({
  result,
  onClose,
  title,
  closeLabel,
}: {
  result: ActionResult | null;
  onClose: () => void;
  title?: string;
  closeLabel?: string;
}) {
  const [lastResult, setLastResult] = useState<ActionResult | null>(result);
  if (result !== null && result !== lastResult) {
    setLastResult(result);
  }

  const displayed = result ?? lastResult;
  const isSuccess = displayed?.success ?? true;

  return (
    <AlertDialog
      open={result !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex items-start gap-3.5">
            <AlertDialogMedia
              className={
                isSuccess
                  ? 'bg-[#edf5ed] text-[#426b46]'
                  : 'bg-[#fff0ee] text-[#9b4038]'
              }
            >
              {isSuccess ? (
                <CheckCircle2 className="size-5" aria-hidden="true" />
              ) : (
                <AlertCircle className="size-5" aria-hidden="true" />
              )}
            </AlertDialogMedia>
            <div className="min-w-0 flex-1">
              <AlertDialogTitle>
                {title ?? (isSuccess ? 'Berhasil' : 'Gagal')}
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-1.5">
                {displayed?.message ?? ''}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction
            type="button"
            onClick={onClose}
            className={
              isSuccess
                ? 'bg-[#30342d] text-white hover:bg-[#bd6849]'
                : 'bg-[#a84940] text-white hover:bg-[#8f3b33]'
            }
          >
            {closeLabel ?? (isSuccess ? 'Mengerti' : 'Tutup')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ConfirmCrudAlertDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Ya, lanjutkan',
  pendingLabel = 'Memproses…',
  cancelLabel = 'Batal',
  variant = 'default',
  pending = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  pendingLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'destructive';
  pending?: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  const [wasOpen, setWasOpen] = useState(open);
  const [cachedDescription, setCachedDescription] = useState<ReactNode>(description);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setCachedDescription(description);
  }

  const displayedDescription = open ? description : cachedDescription;
  const isDestructive = variant === 'destructive';

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (pending) return;
        onOpenChange(nextOpen);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex items-start gap-3.5">
            <AlertDialogMedia
              className={
                isDestructive
                  ? 'bg-[#fff0ee] text-[#a84940]'
                  : 'bg-[#f5f0e9] text-[#bd6849]'
              }
            >
              {isDestructive ? (
                <TriangleAlert className="size-5" aria-hidden="true" />
              ) : (
                <CircleAlert className="size-5" aria-hidden="true" />
              )}
            </AlertDialogMedia>
            <div className="min-w-0 flex-1">
              <AlertDialogTitle>{title}</AlertDialogTitle>
              <AlertDialogDescription className="mt-1.5">
                {displayedDescription}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel type="button" disabled={pending}>
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            disabled={pending}
            onClick={() => void onConfirm()}
            className={
              isDestructive
                ? 'bg-[#a84940] text-white hover:bg-[#8f3b33]'
                : 'bg-[#30342d] text-white hover:bg-[#bd6849]'
            }
          >
            {pending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
