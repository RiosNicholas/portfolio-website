"use client";

import { Dialog as DialogPrimitive } from "radix-ui";
import type * as React from "react";
import { useAnimationsEnabled } from "~/lib/use-animations-enabled";
import { cn } from "~/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogTitle = DialogPrimitive.Title;
const DialogClose = DialogPrimitive.Close;

function DialogContent({
	className,
	...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
	const animate = useAnimationsEnabled();

	return (
		<DialogPrimitive.Portal>
			<DialogPrimitive.Overlay
				className={cn(
					"fixed inset-0 z-50 bg-ground/80",
					animate &&
						"data-open:fade-in-0 data-closed:fade-out-0 data-closed:animate-out data-open:animate-in",
				)}
			/>
			<DialogPrimitive.Content
				aria-describedby={undefined}
				className={cn(
					"fixed inset-0 z-50 m-auto h-fit max-h-[85vh] w-fit max-w-[90vw] overflow-y-auto rounded-3xl bg-surface p-card duration-200",
					animate &&
						"data-open:fade-in-0 data-open:zoom-in-95 data-closed:fade-out-0 data-closed:zoom-out-95 data-closed:animate-out data-open:animate-in",
					className,
				)}
				{...props}
			/>
		</DialogPrimitive.Portal>
	);
}

export { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger };
