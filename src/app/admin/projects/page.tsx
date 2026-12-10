import { ProjectsAdmin } from "~/components/admin/projects-admin";
import { env } from "~/env";

export default function AdminCaseStudiesPage() {
	return <ProjectsAdmin canUpload={!!env.BLOB_READ_WRITE_TOKEN} />;
}
