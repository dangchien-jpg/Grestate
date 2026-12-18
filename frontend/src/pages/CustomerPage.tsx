import Notification from "@/components/notification/notification";
import { Dialog } from "@base-ui/react/dialog";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import AccountMenu from "@/components/layout/account-menu";
import {
  UserNavigation,
  UserMenuTrigger,
} from "@/components/layout/user-sidebar";
import ContactInbox from "@/components/customer/contact-inbox";
import { useAuthStore } from "@/stores/authStore";
import {
  contactError,
  fetchReceivedContactRequests,
  markContactRequestContacted,
  type ListedContact,
} from "@/services/contactService";

function CustomerWorkspace({ name }: { name: string }) {
  const [items, setItems] = useState<ListedContact[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const revision = useRef(0);
  const refresh = useCallback(async () => {
    const version = ++revision.current;
    try {
      const { requests } = await fetchReceivedContactRequests();
      if (version === revision.current) {
        setItems(requests);
        setError("");
      }
    } catch (err) {
      if (version === revision.current) setError(contactError(err));
    }
  }, []);
  useEffect(() => {
    const update = () => {
      if (!document.hidden) void refresh();
    };
    update();
    const timer = window.setInterval(update, 30000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [refresh]);

  async function mark(id: number) {
    setBusy(id);
    setError("");
    try {
      await markContactRequestContacted(id);
      revision.current++;
      setItems(
        (current) =>
          current?.map((row) =>
            row.maYeuCau === id ? { ...row, trangThai: "DA_LIEN_HE" } : row,
          ) ?? null,
      );
    } catch (err) {
      setError(contactError(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog.Root>
      <div className="flex min-h-dvh flex-col bg-white md:flex-row">
        <UserNavigation
          pending={
            items?.filter((row) => row.trangThai === "CHO_LIEN_HE").length
          }
        />
        <main className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-2 border-b bg-card px-3 py-2.5 sm:px-6 sm:py-5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Link
                to="/"
                aria-label="Grestate - Trang chủ"
                className="shrink-0 md:hidden"
              >
                <img src="/Grestate_Icon.svg" alt="" className="size-7" />
              </Link>
              <span className="hidden text-muted-foreground md:inline">
                Trang quản lý /
              </span>
              <h1 className="sr-only md:not-sr-only">Khách hàng</h1>
            </div>
            <div className="flex min-w-0 items-center gap-2 pl-3">
              <Notification />
              <span
                className="hidden md:inline max-w-32 truncate text-sm font-medium sm:max-w-64"
                title={name}
              >
                {name}
              </span>
              <div className="hidden md:block">
                <AccountMenu />
              </div>
              <UserMenuTrigger />
            </div>
          </header>
          <section className="flex min-w-0 grow flex-col">
            <ContactInbox
              items={items}
              error={error}
              busy={busy}
              refresh={refresh}
              mark={mark}
            />
          </section>
        </main>
      </div>
    </Dialog.Root>
  );
}

export default function CustomerPage() {
  const user = useAuthStore((state) => state.user);
  return user ? (
    <CustomerWorkspace key={user.maNguoiDung} name={user.hoTen} />
  ) : null;
}
