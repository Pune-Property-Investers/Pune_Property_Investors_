import GoogleSheetsHub from "../../../../../../components/admin/settings/GoogleSheetsHub";

export const metadata = {
    title: "Google Sheets | Jobs & Property Leads | PPI Admin",
};

export default function GoogleSheetsIntegrationPage() {
    return <GoogleSheetsHub initialTab="jobs" />;
}
