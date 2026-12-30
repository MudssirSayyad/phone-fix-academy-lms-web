'use client';

import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Globe,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { revalidatePublicWebsite } from '@/lib/adminRevalidate';
import { mergeWebsiteContent } from '@/lib/contentDefaults';
import { isSafeAssetUrl, isSafeHttpUrl } from '@/lib/security';
import { repositories } from '@/services/repositories';
import type {
  AppScreenshotItem,
  FaqItem,
  GalleryItem,
  LearningAreaItem,
  WebsiteContent,
} from '@/types';

import { getFriendlyErrorMessage } from '@/lib/errors';
function ImagePreview({ url, alt }: { url?: string; alt: string }) {
  if (!url || !isSafeAssetUrl(url)) return null;
  return (
    <div className="mt-2 h-24 w-40 overflow-hidden rounded-lg border border-border bg-slate-100">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={alt}
        className="h-full w-full object-cover"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    </div>
  );
}

export default function AdminWebsiteContentPage() {
  const [content, setContent] = useState<WebsiteContent>(() =>
    mergeWebsiteContent(null)
  );
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    label: string;
    onConfirm: () => void;
  } | null>(null);

  useEffect(() => {
    repositories.websiteContent
      .getWebsiteContent()
      .then((data) => setContent(mergeWebsiteContent(data)))
      .catch(() => toast.error('Failed to load website content.'))
      .finally(() => setIsLoading(false));
  }, []);

  const validateUrls = (): string | null => {
    const assetChecks: Array<[string, string | undefined]> = [
      ['Company Logo URL', content.company.logoUrl],
      ['Hero Image URL', content.home.heroImageUrl],
      ['About Image URL', content.about.aboutImageUrl],
    ];
    for (const [label, val] of assetChecks) {
      if (val?.trim() && !isSafeAssetUrl(val)) {
        return `${label} must be a relative path (/...) or a valid http/https URL.`;
      }
    }

    const httpChecks: Array<[string, string | undefined]> = [
      ['Promotional YouTube URL', content.home.promoVideoUrl],
      ['Play Store URL', content.home.playStoreUrl],
      ['Google Maps URL', content.contact.googleMapsUrl],
      ['YouTube Channel URL', content.social.youtubeUrl],
      ['Instagram URL', content.social.instagramUrl],
      ['WhatsApp URL', content.social.whatsappUrl],
    ];
    for (const [label, val] of httpChecks) {
      if (val?.trim() && !isSafeHttpUrl(val)) {
        return `${label} must be a valid https:// or http:// URL.`;
      }
    }

    for (const item of content.gallery ?? []) {
      if (item.url.trim() && !isSafeAssetUrl(item.url)) {
        return `Gallery image URL "${item.caption || item.id}" is invalid.`;
      }
    }
    return null;
  };

  const handleSave = async () => {
    if (saving) return;
    const urlError = validateUrls();
    if (urlError) {
      toast.error(urlError);
      return;
    }

    setSaving(true);
    try {
      const updated =
        await repositories.websiteContent.updateWebsiteContent(content);
      setContent(mergeWebsiteContent(updated));
      await revalidatePublicWebsite();
      toast.success('Website content saved & public pages refreshed.');
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Save failed.'));
    } finally {
      setSaving(false);
    }
  };

  const updateGallery = (next: GalleryItem[]) => {
    setContent((prev) => ({
      ...prev,
      gallery: next.map((item, idx) => ({ ...item, order: idx + 1 })),
    }));
  };

  const updateFaqs = (next: FaqItem[]) => {
    setContent((prev) => ({
      ...prev,
      faqs: next.map((item, idx) => ({ ...item, order: idx + 1 })),
    }));
  };

  const updateLearningAreas = (next: LearningAreaItem[]) => {
    setContent((prev) => ({
      ...prev,
      home: { ...prev.home, learningAreas: next },
    }));
  };

  const updateScreenshots = (next: AppScreenshotItem[]) => {
    setContent((prev) => ({
      ...prev,
      home: { ...prev.home, studentAppScreenshots: next },
    }));
  };

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground">Loading website content…</p>
    );
  }

  const gallery = content.gallery ?? [];
  const faqs = content.faqs ?? [];
  const learningAreas = content.home.learningAreas ?? [];
  const screenshots = content.home.studentAppScreenshots ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Website Content Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage all public website sections, gallery images, FAQs, video, app links, and legal drafts from one place.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/" target="_blank" rel="noopener noreferrer">
              <Globe className="h-4 w-4" />
              View Website
            </a>
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving…' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="general" className="space-y-4">
        <TabsList className="flex h-auto flex-wrap justify-start gap-1">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="hero">Hero</TabsTrigger>
          <TabsTrigger value="about">About</TabsTrigger>
          <TabsTrigger value="training">Training</TabsTrigger>
          <TabsTrigger value="gallery">Gallery</TabsTrigger>
          <TabsTrigger value="video">Promo Video</TabsTrigger>
          <TabsTrigger value="app">Student App</TabsTrigger>
          <TabsTrigger value="faq">FAQ</TabsTrigger>
          <TabsTrigger value="contact">Contact &amp; Social</TabsTrigger>
          <TabsTrigger value="footer">Footer &amp; Legal</TabsTrigger>
        </TabsList>

        {/* General Information */}
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle>General Information</CardTitle>
              <CardDescription>
                Core academy identity shown across the navbar, footer, and metadata.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Company Name</Label>
                  <Input
                    value={content.company.name}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        company: { ...content.company, name: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Tagline</Label>
                  <Input
                    value={content.company.tagline}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        company: { ...content.company, tagline: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Logo Image URL</Label>
                <Input
                  placeholder="/images/app-logo.png or https://..."
                  value={content.company.logoUrl}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      company: { ...content.company, logoUrl: e.target.value },
                    })
                  }
                />
                <ImagePreview
                  url={content.company.logoUrl}
                  alt="Company logo preview"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Short Description</Label>
                <Textarea
                  rows={2}
                  value={content.company.shortDescription}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      company: {
                        ...content.company,
                        shortDescription: e.target.value,
                      },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Detailed Company Description</Label>
                <Textarea
                  rows={4}
                  value={content.company.fullDescription}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      company: {
                        ...content.company,
                        fullDescription: e.target.value,
                      },
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Hero Section */}
        <TabsContent value="hero">
          <Card>
            <CardHeader>
              <CardTitle>Hero Section</CardTitle>
              <CardDescription>
                Top banner shown on the Home page. Demo button price is pulled automatically from your published demo course.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Introductory Label</Label>
                <Input
                  value={content.home.heroLabel ?? ''}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      home: { ...content.home, heroLabel: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Main Heading</Label>
                <Input
                  value={content.home.heroHeading}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      home: { ...content.home, heroHeading: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Supporting Description</Label>
                <Textarea
                  rows={3}
                  value={content.home.heroDescription}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      home: { ...content.home, heroDescription: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Hero Image URL</Label>
                <Input
                  placeholder="/images/website/hero/hero-technician.jpg or https://..."
                  value={content.home.heroImageUrl}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      home: { ...content.home, heroImageUrl: e.target.value },
                    })
                  }
                />
                <ImagePreview
                  url={content.home.heroImageUrl}
                  alt="Hero preview"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Supporting Highlights (up to 3, one per line)</Label>
                <Textarea
                  rows={3}
                  value={(content.home.heroHighlights ?? []).join('\n')}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      home: {
                        ...content.home,
                        heroHighlights: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .slice(0, 3),
                      },
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* About Academy */}
        <TabsContent value="about">
          <Card>
            <CardHeader>
              <CardTitle>About Academy</CardTitle>
              <CardDescription>
                Shown in the Home page introduction and About Us page.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>About Heading</Label>
                <Input
                  value={content.about.heading ?? ''}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      about: { ...content.about, heading: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>About Description</Label>
                <Textarea
                  rows={3}
                  value={content.about.description}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      about: { ...content.about, description: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>About Image URL</Label>
                <Input
                  placeholder="/images/website/about/about-classroom.jpg or https://..."
                  value={content.about.aboutImageUrl ?? ''}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      about: { ...content.about, aboutImageUrl: e.target.value },
                    })
                  }
                />
                <ImagePreview
                  url={content.about.aboutImageUrl}
                  alt="About section preview"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Mission</Label>
                  <Textarea
                    rows={3}
                    value={content.about.mission}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        about: { ...content.about, mission: e.target.value },
                        company: { ...content.company, mission: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Vision</Label>
                  <Textarea
                    rows={3}
                    value={content.about.vision}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        about: { ...content.about, vision: e.target.value },
                        company: { ...content.company, vision: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Academy Highlights (one per line)</Label>
                <Textarea
                  rows={4}
                  value={content.company.highlights.join('\n')}
                  onChange={(e) => {
                    const items = e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    setContent({
                      ...content,
                      company: { ...content.company, highlights: items },
                      about: { ...content.about, highlights: items },
                    });
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Training & Learning Areas */}
        <TabsContent value="training">
          <div className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>What You Will Learn</CardTitle>
                  <CardDescription>
                    Editorial learning areas displayed on Home and About pages.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    updateLearningAreas([
                      ...learningAreas,
                      {
                        id: `la-${Date.now()}`,
                        title: '',
                        description: '',
                        imageUrl: '/images/website/courses/course-hardware.jpg',
                      },
                    ])
                  }
                >
                  <Plus className="h-4 w-4" />
                  Add Area
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {learningAreas.map((area, idx) => (
                  <div
                    key={area.id}
                    className="space-y-3 rounded-xl border border-border bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">
                        Area #{idx + 1}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setConfirmDelete({
                            label: `learning area "${area.title || `#${idx + 1}`}"`,
                            onConfirm: () =>
                              updateLearningAreas(
                                learningAreas.filter((a) => a.id !== area.id)
                              ),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" />
                      </Button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input
                        placeholder="Title"
                        value={area.title}
                        onChange={(e) => {
                          const next = [...learningAreas];
                          next[idx] = { ...area, title: e.target.value };
                          updateLearningAreas(next);
                        }}
                      />
                      <Input
                        placeholder="Image URL"
                        value={area.imageUrl ?? ''}
                        onChange={(e) => {
                          const next = [...learningAreas];
                          next[idx] = { ...area, imageUrl: e.target.value };
                          updateLearningAreas(next);
                        }}
                      />
                    </div>
                    <Textarea
                      rows={2}
                      placeholder="Short description"
                      value={area.description}
                      onChange={(e) => {
                        const next = [...learningAreas];
                        next[idx] = { ...area, description: e.target.value };
                        updateLearningAreas(next);
                      }}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Why Choose Us</CardTitle>
                <CardDescription>
                  Concise trust-building highlights shown on the Home page.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {content.home.whyChooseUs.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid gap-3 rounded-xl border border-border bg-slate-50/70 p-4 sm:grid-cols-2"
                  >
                    <Input
                      placeholder="Title"
                      value={item.title}
                      onChange={(e) => {
                        const next = [...content.home.whyChooseUs];
                        next[idx] = { ...item, title: e.target.value };
                        setContent({
                          ...content,
                          home: { ...content.home, whyChooseUs: next },
                        });
                      }}
                    />
                    <Input
                      placeholder="Description"
                      value={item.description}
                      onChange={(e) => {
                        const next = [...content.home.whyChooseUs];
                        next[idx] = { ...item, description: e.target.value };
                        setContent({
                          ...content,
                          home: { ...content.home, whyChooseUs: next },
                        });
                      }}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Gallery */}
        <TabsContent value="gallery">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Training &amp; Equipment Gallery</CardTitle>
                <CardDescription>
                  Add, reorder, enable/disable, or replace workshop photographs (up to 6 shown publicly).
                </CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  updateGallery([
                    ...gallery,
                    {
                      id: `gal-${Date.now()}`,
                      url: '',
                      caption: '',
                      altText: '',
                      order: gallery.length + 1,
                      enabled: true,
                    },
                  ])
                }
              >
                <Plus className="h-4 w-4" />
                Add Image
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {gallery.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No gallery images added. The gallery section will stay hidden on the public website.
                </p>
              ) : (
                gallery.map((item, idx) => (
                  <div
                    key={item.id}
                    className="space-y-3 rounded-xl border border-border bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        Photo #{idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 text-xs">
                          <Switch
                            checked={item.enabled}
                            onCheckedChange={(checked) => {
                              const next = [...gallery];
                              next[idx] = { ...item, enabled: checked };
                              updateGallery(next);
                            }}
                          />
                          <span>{item.enabled ? 'Visible' : 'Hidden'}</span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={idx === 0}
                          onClick={() => {
                            const next = [...gallery];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            updateGallery(next);
                          }}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={idx === gallery.length - 1}
                          onClick={() => {
                            const next = [...gallery];
                            [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                            updateGallery(next);
                          }}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setConfirmDelete({
                              label: `gallery image "${item.caption || `#${idx + 1}`}"`,
                              onConfirm: () =>
                                updateGallery(gallery.filter((g) => g.id !== item.id)),
                            })
                          }
                        >
                          <Trash2 className="h-4 w-4 text-rose-600" />
                        </Button>
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Input
                        placeholder="Image URL (/images/... or https://...)"
                        value={item.url}
                        onChange={(e) => {
                          const next = [...gallery];
                          next[idx] = { ...item, url: e.target.value };
                          updateGallery(next);
                        }}
                      />
                      <Input
                        placeholder="Caption"
                        value={item.caption}
                        onChange={(e) => {
                          const next = [...gallery];
                          next[idx] = { ...item, caption: e.target.value };
                          updateGallery(next);
                        }}
                      />
                      <Input
                        placeholder="Alt text (for accessibility)"
                        value={item.altText}
                        onChange={(e) => {
                          const next = [...gallery];
                          next[idx] = { ...item, altText: e.target.value };
                          updateGallery(next);
                        }}
                      />
                    </div>
                    <ImagePreview url={item.url} alt={item.altText || item.caption} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Promotional Video */}
        <TabsContent value="video">
          <Card>
            <CardHeader>
              <CardTitle>Promotional Video</CardTitle>
              <CardDescription>
                Embedded with click-to-load privacy-enhanced YouTube player. Automatically hidden if disabled or empty.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Show Promotional Video Section
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Requires a valid academy YouTube video URL below.
                  </p>
                </div>
                <Switch
                  checked={Boolean(content.home.promoVideoEnabled)}
                  onCheckedChange={(checked) =>
                    setContent({
                      ...content,
                      home: { ...content.home, promoVideoEnabled: checked },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>YouTube Video URL</Label>
                <Input
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={content.home.promoVideoUrl}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      home: { ...content.home, promoVideoUrl: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Section Heading</Label>
                <Input
                  value={content.home.promoVideoHeading ?? ''}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      home: { ...content.home, promoVideoHeading: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Section Description</Label>
                <Textarea
                  rows={2}
                  value={content.home.promoVideoDescription ?? ''}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      home: {
                        ...content.home,
                        promoVideoDescription: e.target.value,
                      },
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Student App */}
        <TabsContent value="app">
          <Card>
            <CardHeader>
              <CardTitle>Android Student Application Section</CardTitle>
              <CardDescription>
                Google Play button appears only when a published listing URL (`?id=...`) is provided.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Show Student App Section
                  </p>
                </div>
                <Switch
                  checked={content.home.studentAppEnabled !== false}
                  onCheckedChange={(checked) =>
                    setContent({
                      ...content,
                      home: { ...content.home, studentAppEnabled: checked },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Section Title</Label>
                <Input
                  value={content.home.appSectionTitle}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      home: { ...content.home, appSectionTitle: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea
                  rows={3}
                  value={content.home.appSectionDescription}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      home: {
                        ...content.home,
                        appSectionDescription: e.target.value,
                      },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Published Google Play Store URL (Optional)</Label>
                <Input
                  placeholder="https://play.google.com/store/apps/details?id=..."
                  value={content.home.playStoreUrl}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      home: { ...content.home, playStoreUrl: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Feature Highlights (one per line)</Label>
                <Textarea
                  rows={4}
                  value={(content.home.studentAppHighlights ?? []).join('\n')}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      home: {
                        ...content.home,
                        studentAppHighlights: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                />
              </div>
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <Label>App Screenshots (Optional, up to 2 shown)</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateScreenshots([
                        ...screenshots,
                        {
                          id: `shot-${Date.now()}`,
                          url: '',
                          caption: '',
                          altText: '',
                        },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Screenshot
                  </Button>
                </div>
                {screenshots.map((shot, idx) => (
                  <div
                    key={shot.id}
                    className="grid gap-3 rounded-xl border border-border bg-slate-50/70 p-3 sm:grid-cols-3"
                  >
                    <Input
                      placeholder="Screenshot URL"
                      value={shot.url}
                      onChange={(e) => {
                        const next = [...screenshots];
                        next[idx] = { ...shot, url: e.target.value };
                        updateScreenshots(next);
                      }}
                    />
                    <Input
                      placeholder="Alt text"
                      value={shot.altText}
                      onChange={(e) => {
                        const next = [...screenshots];
                        next[idx] = { ...shot, altText: e.target.value };
                        updateScreenshots(next);
                      }}
                    />
                    <div className="flex items-center justify-end">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          updateScreenshots(
                            screenshots.filter((s) => s.id !== shot.id)
                          )
                        }
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* FAQ */}
        <TabsContent value="faq">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Frequently Asked Questions</CardTitle>
                <CardDescription>
                  Manage questions and answers shown on the Home page accordion.
                </CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  updateFaqs([
                    ...faqs,
                    {
                      id: `faq-${Date.now()}`,
                      question: '',
                      answer: '',
                      order: faqs.length + 1,
                      enabled: true,
                    },
                  ])
                }
              >
                <Plus className="h-4 w-4" />
                Add FAQ
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {faqs.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No FAQs configured. Section stays hidden publicly.
                </p>
              ) : (
                faqs.map((faq, idx) => (
                  <div
                    key={faq.id}
                    className="space-y-3 rounded-xl border border-border bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        FAQ #{idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 text-xs">
                          <Switch
                            checked={faq.enabled}
                            onCheckedChange={(checked) => {
                              const next = [...faqs];
                              next[idx] = { ...faq, enabled: checked };
                              updateFaqs(next);
                            }}
                          />
                          <span>{faq.enabled ? 'Visible' : 'Hidden'}</span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={idx === 0}
                          onClick={() => {
                            const next = [...faqs];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            updateFaqs(next);
                          }}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={idx === faqs.length - 1}
                          onClick={() => {
                            const next = [...faqs];
                            [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                            updateFaqs(next);
                          }}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setConfirmDelete({
                              label: `FAQ "${faq.question || `#${idx + 1}`}"`,
                              onConfirm: () =>
                                updateFaqs(faqs.filter((f) => f.id !== faq.id)),
                            })
                          }
                        >
                          <Trash2 className="h-4 w-4 text-rose-600" />
                        </Button>
                      </div>
                    </div>
                    <Input
                      placeholder="Question"
                      value={faq.question}
                      onChange={(e) => {
                        const next = [...faqs];
                        next[idx] = { ...faq, question: e.target.value };
                        updateFaqs(next);
                      }}
                    />
                    <Textarea
                      rows={2}
                      placeholder="Answer"
                      value={faq.answer}
                      onChange={(e) => {
                        const next = [...faqs];
                        next[idx] = { ...faq, answer: e.target.value };
                        updateFaqs(next);
                      }}
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Contact & Social */}
        <TabsContent value="contact">
          <Card>
            <CardHeader>
              <CardTitle>Contact &amp; Social Links</CardTitle>
              <CardDescription>
                Used across the Top Bar, Contact page, WhatsApp CTAs, and Footer.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Phone Number</Label>
                  <Input
                    value={content.contact.mobileNumber}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        contact: {
                          ...content.contact,
                          mobileNumber: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Email Address</Label>
                  <Input
                    type="email"
                    value={content.contact.email}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        contact: { ...content.contact, email: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Address</Label>
                  <Input
                    value={content.contact.address}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        contact: { ...content.contact, address: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Business Hours</Label>
                  <Input
                    placeholder="Mon – Sat, 10:00 AM – 7:00 PM IST"
                    value={content.contact.businessHours ?? ''}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        contact: {
                          ...content.contact,
                          businessHours: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Google Maps URL</Label>
                  <Input
                    value={content.contact.googleMapsUrl}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        contact: {
                          ...content.contact,
                          googleMapsUrl: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>WhatsApp URL</Label>
                  <Input
                    placeholder="https://wa.me/91..."
                    value={content.social.whatsappUrl ?? ''}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        social: { ...content.social, whatsappUrl: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>YouTube Channel URL</Label>
                  <Input
                    value={content.social.youtubeUrl}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        social: { ...content.social, youtubeUrl: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Instagram URL</Label>
                  <Input
                    value={content.social.instagramUrl}
                    onChange={(e) =>
                      setContent({
                        ...content,
                        social: {
                          ...content.social,
                          instagramUrl: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Footer & Legal */}
        <TabsContent value="footer">
          <Card>
            <CardHeader>
              <CardTitle>Footer &amp; Legal Pages</CardTitle>
              <CardDescription>
                Review and approve draft Privacy Policy and Terms &amp; Conditions before publishing live.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Footer Description</Label>
                <Textarea
                  rows={2}
                  value={content.footer.description}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      footer: { ...content.footer, description: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Privacy Policy Content (Plain Text / Paragraphs)</Label>
                <Textarea
                  rows={8}
                  value={content.legal?.privacyPolicyContent ?? ''}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      legal: {
                        ...content.legal,
                        privacyPolicyContent: e.target.value,
                      },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Terms &amp; Conditions Content (Plain Text / Paragraphs)</Label>
                <Textarea
                  rows={8}
                  value={content.legal?.termsContent ?? ''}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      legal: {
                        ...content.legal,
                        termsContent: e.target.value,
                      },
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        title="Remove Item?"
        description={`Are you sure you want to remove ${confirmDelete?.label}? Save Changes afterward to publish the update.`}
        confirmLabel="Remove"
        onConfirm={() => {
          confirmDelete?.onConfirm();
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
