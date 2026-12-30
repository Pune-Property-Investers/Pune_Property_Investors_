import GoogleSheetsHub from "../../../../../../components/admin/settings/GoogleSheetsHub";

export const metadata = {
    title: "Google Sheets | Property Leads | PPI Admin",
};

export default function PropertyLeadsSheetsPage() {
    return <GoogleSheetsHub initialTab="property" />;
}
