"use client";

import { useState } from "react";
import {
	AdminField,
	AdminInput,
	AdminLoading,
	AdminPageHeader,
	AdminTextarea,
	useFlash,
} from "~/components/admin/admin-ui";
import { AdminEditor, AdminGroup } from "~/components/admin/editor";
import { type ProfileInput, profileInput } from "~/server/api/schemas/profile";
import { api } from "~/trpc/react";

type ProfileField = {
	key: keyof ProfileInput;
	label: string;
	hint?: string;
	multiline?: boolean;
};

const groups: { title: string; fields: ProfileField[] }[] = [
	{
		title: "About you",
		fields: [
			{ key: "intro", label: "Intro" },
			{
				key: "summary",
				label: "Summary",
				multiline: true,
				hint: "Markdown. Separate paragraphs with a blank line.",
			},
			{
				key: "status",
				label: "Status",
				multiline: true,
				hint: "Wrap words in **double asterisks** to emphasize them. No other formatting.",
			},
		],
	},
	{
		title: "Current job",
		fields: [
			{ key: "employer", label: "Employer" },
			{ key: "team", label: "Team" },
		],
	},
	{
		title: "Location",
		fields: [
			{ key: "city", label: "City" },
			{ key: "region", label: "State or region" },
		],
	},
	{
		title: "Page intros",
		fields: [
			{ key: "projectsLede", label: "Projects page intro" },
			{ key: "writingLede", label: "Writing page intro" },
			{ key: "contactLede", label: "Contact section intro" },
		],
	},
];

export default function AdminProfilePage() {
	const { data, isLoading, isError, error } = api.profile.get.useQuery();

	return (
		<div>
			<AdminPageHeader
				description="Text used around the site: your intro and summary on the About page, your status, location and job on the home page, and the short intros on the Projects, Writing and contact sections."
				title="Profile"
			/>

			{isLoading && <AdminLoading />}
			{isError && <p className="text-destructive text-sm">{error.message}</p>}
			{data && <ProfileForm initial={data} />}
		</div>
	);
}

function ProfileForm({ initial }: { initial: ProfileInput }) {
	const utils = api.useUtils();
	const [form, setForm] = useState(initial);
	const [saved, setSaved] = useState(initial);
	const [error, setError] = useState<string | null>(null);
	const [message, flash] = useFlash();

	const update = api.profile.update.useMutation({
		onSuccess: (_data, variables) => {
			setSaved(variables);
			utils.profile.get.invalidate();
			flash("Saved");
		},
		onError: (e) => setError(e.message),
	});

	function submit() {
		setError(null);
		if (groups.some((g) => g.fields.some((f) => !form[f.key].trim()))) {
			setError("Every field is required.");
			return;
		}
		update.mutate(form);
	}

	return (
		<AdminEditor
			dirty={JSON.stringify(form) !== JSON.stringify(saved)}
			error={error}
			onSave={submit}
			pending={update.isPending}
			saved={message}
			title="Edit profile"
		>
			{groups.map((g) => (
				<AdminGroup key={g.title} title={g.title}>
					{g.fields.map((f) => {
						const onChange = (
							e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
						) => setForm((s) => ({ ...s, [f.key]: e.target.value }));
						const maxLength = profileInput.shape[f.key].maxLength ?? undefined;
						return (
							<AdminField
								className={f.multiline ? "sm:col-span-2" : undefined}
								hint={f.hint}
								htmlFor={f.key}
								key={f.key}
								label={f.label}
							>
								{f.multiline ? (
									<AdminTextarea
										id={f.key}
										maxLength={maxLength}
										onChange={onChange}
										value={form[f.key]}
									/>
								) : (
									<AdminInput
										id={f.key}
										maxLength={maxLength}
										onChange={onChange}
										value={form[f.key]}
									/>
								)}
							</AdminField>
						);
					})}
				</AdminGroup>
			))}
		</AdminEditor>
	);
}
