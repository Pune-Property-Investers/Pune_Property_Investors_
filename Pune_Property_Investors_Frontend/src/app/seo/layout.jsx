import { SeoAuthProvider } from "../../context/SeoAuthContext";
import { ToastProvider } from "../../context/ToastContext";
import ToastContainer from "../../components/admin/common/ToastContainer";
import "../../styles/seo/seo.css";

export const metadata = {
    title: "PPI SEO Workspace",
    robots: {
        index: false,
        follow: false,
    },
};

export default function SeoRootLayout({ children }) {
    return (
        <SeoAuthProvider>
            <ToastProvider>
                {children}
                <ToastContainer />
            </ToastProvider>
        </SeoAuthProvider>
    );
}
