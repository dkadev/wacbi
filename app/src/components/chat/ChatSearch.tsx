import React from 'react';

import { Input } from "@/components/ui/input"

interface ChatSearchProps {
    table: any;
}

// The search text is the table's global filter state; it is evaluated
// server-side (mapped to the `name` query param), never client-side.
const ChatSearch: React.FC<ChatSearchProps> = ({ table }) => {

    return (
        <Input
            placeholder="Search chat..."
            value={(table.state.globalFilter as string) ?? ""}
            onChange={(event) => table.setGlobalFilter(event.target.value)}
            className="max-w-sm"
        />
    );
};

export default ChatSearch;
