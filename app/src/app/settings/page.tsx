import AppearanceSection from "@/components/settings/AppearanceSection"
import ChatSection from "@/components/settings/ChatSection"

export default function Settings() {
    return (
        <div className="container mx-auto py-10">
            <h1 className="scroll-m-20 text-4xl font-extrabold tracking-tight lg:text-5xl">Settings</h1>
            <div className="mt-6 max-w-2xl space-y-6">
                <AppearanceSection />
                <ChatSection />
            </div>
        </div>
    )
}
