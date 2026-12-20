"use client";

import Link from "next/link";
import { Camera, ExternalLink, Loader2, Trash2, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Field } from "@/components/erp/Field";
import { PageHeader } from "@/components/erp/PageHeader";
import { ContactPhonesEditor } from "@/components/profile/ContactPhonesEditor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";
import { getMainSiteUrl } from "@/lib/portals";
import { apiErrorMessage } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";

export default function AgentPortalProfilePage() {
  const { user, updateProfile } = useAuth();
  const profile = user?.agent_profile;
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [extraPhones, setExtraPhones] = useState<string[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [title, setTitle] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setDisplayName(profile?.display_name || user.display_name || "");
    setTitle(profile?.title || "");
    setEmail(user.email || profile?.email || "");
    setBio(profile?.bio || "");
    setExtraPhones(profile?.contact_phones || []);
    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, [user, profile]);

  const currentAvatar = preview || user?.avatar_url || profile?.avatar_url || null;
  const loginPhone = user?.phone || profile?.phone || "";

  const onPickFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return void toast.error("Зөвхөн зураг сонгоно уу");
    if (file.size > 5 * 1024 * 1024) return void toast.error("Зураг 5MB-аас бага байх ёстой");
    setPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    // Зураг сонгоход шууд хадгална
    setSaving(true);
    try {
      await updateProfile({ avatar: file });
      toast.success("Профайл зураг хадгалагдлаа");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Зураг хадгалахад алдаа гарлаа"));
      setPreview(null);
    } finally {
      setSaving(false);
    }
  };

  const removeAvatar = async () => {
    setSaving(true);
    try {
      await updateProfile({ clear_avatar: true });
      setPreview(null);
      toast.success("Профайл зураг устгалаа");
    } catch {
      toast.error("Устгахад алдаа гарлаа");
    } finally {
      setSaving(false);
    }
  };

  const onSave = async () => {
    if (!displayName.trim()) return setNameError("Нэр оруулна уу");
    setSaving(true);
    try {
      await updateProfile({
        display_name: displayName.trim(),
        title: title.trim(),
        email: email.trim(),
        bio: bio.trim(),
        contact_phones: extraPhones,
        first_name: displayName.trim().split(/\s+/)[0] || undefined,
      });
      toast.success("Профайл хадгалагдлаа");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Хадгалахад алдаа гарлаа"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Профайл"
        description="Нэр, албан тушаал, профайл зураг. Зарын дэлгэрэнгүй дээр харагдана."
        actions={
          profile?.id ? (
            <Button size="sm" variant="outline" asChild>
              <Link href={getMainSiteUrl(`/agents/${profile.id}`)}>
                <ExternalLink /> Нийтэд харагдах профайл
              </Link>
            </Button>
          ) : null
        }
      />

      <Card>
        <CardContent className="space-y-4 py-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <div className="flex size-20 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-primary">
                {currentAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={currentAvatar} alt="" className="size-full object-cover" />
                ) : (
                  <User className="size-8" />
                )}
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full bg-primary text-white shadow"
                aria-label="Зураг солих"
              >
                <Camera className="size-3.5" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  void onPickFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-[13px] font-semibold">Профайл зураг</p>
              <p className="text-[11px] text-muted-foreground">JPG, PNG, WEBP · хамгийн ихдээ 5MB</p>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} disabled={saving}>
                  Зураг сонгох
                </Button>
                {currentAvatar ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    disabled={saving}
                    onClick={() => void removeAvatar()}
                  >
                    <Trash2 /> Устгах
                  </Button>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {profile?.is_verified ? <Badge variant="info">Баталгаажсан</Badge> : <Badge variant="muted">Энгийн</Badge>}
              {profile?.membership_status_display ? (
                <Badge variant="outline">{profile.membership_status_display}</Badge>
              ) : null}
            </div>
          </div>

          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void onSave();
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Нэршил" required error={nameError}>
                <Input
                  value={displayName}
                  placeholder="Жишээ: Бат-Эрдэнэ"
                  aria-invalid={Boolean(nameError)}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    setNameError(null);
                  }}
                />
              </Field>
              <Field label="Албан тушаал">
                <Input value={title} placeholder="Жишээ: Senior broker" onChange={(e) => setTitle(e.target.value)} />
              </Field>
              <Field label="И-мэйл">
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Field label="Компани">
                <Input
                  disabled
                  value={profile?.organization_name || profile?.organization_detail?.company_name || "—"}
                />
              </Field>
              <Field label="Утас" hint="Нэвтрэх дугаар солигдохгүй. Нэмэлт дугаараа доор оруулна.">
                <Input disabled value={loginPhone} />
              </Field>
            </div>
            <Field label="Нэмэлт дугаар">
              <ContactPhonesEditor loginPhone={loginPhone} extras={extraPhones} onChange={setExtraPhones} />
            </Field>
            <Field label="Танилцуулга" hint={`${bio.length} / 1000`}>
              <Textarea
                rows={4}
                maxLength={1000}
                value={bio}
                placeholder="Өөрийнхөө тухай товч..."
                onChange={(e) => setBio(e.target.value)}
              />
            </Field>
            <div className="flex justify-end border-t pt-3">
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="animate-spin" /> : null}
                Хадгалах
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
