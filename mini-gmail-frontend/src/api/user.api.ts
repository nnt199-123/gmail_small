import type { BackendRecipient } from "./contracts";
import { apiRequest } from "./http";

export type Recipient = {
  id: string;
  email: string;
};

export const userApi = {
  async searchRecipients(query: string): Promise<Recipient[]> {
    const q = query.trim();
    if (!q) {
      return [];
    }

    const encoded = encodeURIComponent(q);
    const recipients = await apiRequest<BackendRecipient[]>(`/users?q=${encoded}`);

    return recipients.map((recipient) => ({
      id: recipient.id,
      email: recipient.email,
    }));
  },
};
