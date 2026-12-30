'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ChevronRight,
  Cpu,
  Edit3,
  ExternalLink,
  FileText,
  Plus,
  Search,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  cn,
  extractPdfFileName,
  formatFileSize,
  isValidHttpUrl,
  normalizeOnlinePdfUrl,
} from '@/lib/utils';
import { repositories } from '@/services/repositories';
import type { FaultBrand, FaultModel, FaultPdf } from '@/types';

const brandSchema = z.object({
  name: z.string().trim().min(2, 'Brand name is required'),
  tagline: z.string().trim().min(3, 'Tagline is required'),
  accentColorHex: z.string().trim().min(4, 'Color hex is required'),
});

const modelSchema = z.object({
  name: z.string().trim().min(2, 'Model name is required'),
  seriesOrChipset: z.string().trim().min(2, 'Chipset / model code is required'),
  faultSummary: z.string().trim().min(4, 'Fault summary is required'),
});

const pdfSchema = z.object({
  title: z.string().trim().min(2, 'PDF title is required'),
  description: z.string().trim().min(4, 'Description is required'),
  pdfUrl: z
    .string()
    .trim()
    .refine(
      (val) => isValidHttpUrl(val),
      'Please enter a valid online PDF URL (https://...)'
    ),
  pageCount: z.coerce.number().min(1).max(500),
  status: z.enum(['enabled', 'disabled']),
});

type BrandFormValues = z.infer<typeof brandSchema>;
type ModelFormValues = z.infer<typeof modelSchema>;
type PdfFormValues = z.infer<typeof pdfSchema>;

export default function AdminFaultFindingsPage() {
  const [brands, setBrands] = useState<FaultBrand[]>([]);
  const [models, setModels] = useState<FaultModel[]>([]);
  const [pdfs, setPdfs] = useState<FaultPdf[]>([]);

  const [selectedBrand, setSelectedBrand] = useState<FaultBrand | null>(null);
  const [selectedModel, setSelectedModel] = useState<FaultModel | null>(null);

  const [brandSearch, setBrandSearch] = useState('');
  const [modelSearch, setModelSearch] = useState('');
  const [isLoadingBrands, setIsLoadingBrands] = useState(true);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [isLoadingPdfs, setIsLoadingPdfs] = useState(false);

  // Dialogs
  const [brandDialogOpen, setBrandDialogOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<FaultBrand | null>(null);
  const [deleteBrandTarget, setDeleteBrandTarget] = useState<FaultBrand | null>(null);

  const [modelDialogOpen, setModelDialogOpen] = useState(false);
  const [editingModel, setEditingModel] = useState<FaultModel | null>(null);
  const [deleteModelTarget, setDeleteModelTarget] = useState<FaultModel | null>(null);

  const [pdfDialogOpen, setPdfDialogOpen] = useState(false);
  const [editingPdf, setEditingPdf] = useState<FaultPdf | null>(null);
  const [deletePdfTarget, setDeletePdfTarget] = useState<FaultPdf | null>(null);

  const [deleteLoading, setDeleteLoading] = useState(false);

  const brandForm = useForm<BrandFormValues>({
    resolver: zodResolver(brandSchema),
    defaultValues: { name: '', tagline: '', accentColorHex: '#1428A0' },
  });

  const modelForm = useForm<ModelFormValues>({
    resolver: zodResolver(modelSchema),
    defaultValues: { name: '', seriesOrChipset: '', faultSummary: '' },
  });

  const pdfForm = useForm<PdfFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(pdfSchema) as any,
    defaultValues: {
      title: '',
      description: '',
      pdfUrl: '',
      pageCount: 1,
      status: 'enabled',
    },
  });

  const loadBrands = async (preferredBrandId?: string) => {
    setIsLoadingBrands(true);
    try {
      const list = await repositories.faultFindings.getAllBrands();
      setBrands(list);
      const nextBrand =
        list.find((b) => b.id === (preferredBrandId ?? selectedBrand?.id)) ??
        list[0] ??
        null;
      setSelectedBrand(nextBrand);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load brands.');
    } finally {
      setIsLoadingBrands(false);
    }
  };

  const loadModels = async (brandId: string, preferredModelId?: string) => {
    setIsLoadingModels(true);
    try {
      const list = await repositories.faultFindings.getModelsByBrand(brandId);
      setModels(list);
      const nextModel =
        list.find((m) => m.id === (preferredModelId ?? selectedModel?.id)) ??
        list[0] ??
        null;
      setSelectedModel(nextModel);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load models.');
    } finally {
      setIsLoadingModels(false);
    }
  };

  const loadPdfs = async (modelId: string) => {
    setIsLoadingPdfs(true);
    try {
      const list = await repositories.faultFindings.getPdfsByModel(modelId);
      setPdfs(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load PDFs.');
    } finally {
      setIsLoadingPdfs(false);
    }
  };

  useEffect(() => {
    loadBrands();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedBrand) {
      setModels([]);
      setSelectedModel(null);
      return;
    }
    loadModels(selectedBrand.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBrand?.id]);

  const selectedModelId = selectedModel?.id;
  useEffect(() => {
    if (!selectedModelId) {
      setPdfs([]);
      return;
    }
    loadPdfs(selectedModelId);
  }, [selectedModelId]);

  const filteredBrands = brands.filter((b) => {
    const q = brandSearch.trim().toLowerCase();
    return !q || b.name.toLowerCase().includes(q) || b.tagline.toLowerCase().includes(q);
  });

  const filteredModels = models.filter((m) => {
    const q = modelSearch.trim().toLowerCase();
    return (
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.seriesOrChipset.toLowerCase().includes(q) ||
      m.faultSummary.toLowerCase().includes(q)
    );
  });

  // Brand CRUD
  const openCreateBrand = () => {
    setEditingBrand(null);
    brandForm.reset({ name: '', tagline: '', accentColorHex: '#0F4C81' });
    setBrandDialogOpen(true);
  };

  const openEditBrand = (brand: FaultBrand) => {
    setEditingBrand(brand);
    brandForm.reset({
      name: brand.name,
      tagline: brand.tagline,
      accentColorHex: brand.accentColorHex,
    });
    setBrandDialogOpen(true);
  };

  const submitBrand = async (values: BrandFormValues) => {
    try {
      let targetId: string | undefined;
      if (editingBrand) {
        const updated = await repositories.faultFindings.updateBrand(editingBrand.id, values);
        targetId = updated.id;
        toast.success('Brand updated');
      } else {
        const created = await repositories.faultFindings.createBrand(values);
        targetId = created.id;
        toast.success('Brand created');
      }
      setBrandDialogOpen(false);
      await loadBrands(targetId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save brand.');
    }
  };

  const confirmDeleteBrand = async () => {
    if (!deleteBrandTarget) return;
    setDeleteLoading(true);
    try {
      await repositories.faultFindings.deleteBrand(deleteBrandTarget.id);
      toast.success('Brand deleted');
      setDeleteBrandTarget(null);
      await loadBrands();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Model CRUD
  const openCreateModel = () => {
    setEditingModel(null);
    modelForm.reset({ name: '', seriesOrChipset: '', faultSummary: '' });
    setModelDialogOpen(true);
  };

  const openEditModel = (model: FaultModel) => {
    setEditingModel(model);
    modelForm.reset({
      name: model.name,
      seriesOrChipset: model.seriesOrChipset,
      faultSummary: model.faultSummary,
    });
    setModelDialogOpen(true);
  };

  const submitModel = async (values: ModelFormValues) => {
    if (!selectedBrand) return;
    try {
      let targetId: string | undefined;
      if (editingModel) {
        const updated = await repositories.faultFindings.updateModel(editingModel.id, values);
        targetId = updated.id;
        toast.success('Model updated');
      } else {
        const created = await repositories.faultFindings.createModel({
          brandId: selectedBrand.id,
          ...values,
        });
        targetId = created.id;
        toast.success('Model added');
      }
      setModelDialogOpen(false);
      await loadBrands(selectedBrand.id);
      await loadModels(selectedBrand.id, targetId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save model.');
    }
  };

  const confirmDeleteModel = async () => {
    if (!deleteModelTarget || !selectedBrand) return;
    setDeleteLoading(true);
    try {
      await repositories.faultFindings.deleteModel(deleteModelTarget.id);
      toast.success('Model deleted');
      setDeleteModelTarget(null);
      await loadBrands(selectedBrand.id);
      await loadModels(selectedBrand.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeleteLoading(false);
    }
  };

  // PDF CRUD
  const openCreatePdf = () => {
    setEditingPdf(null);
    pdfForm.reset({
      title: selectedModel ? `${selectedModel.name} — ` : '',
      description: '',
      pdfUrl: '',
      pageCount: 1,
      status: 'enabled',
    });
    setPdfDialogOpen(true);
  };

  const openEditPdf = (pdf: FaultPdf) => {
    setEditingPdf(pdf);
    pdfForm.reset({
      title: pdf.title,
      description: pdf.description,
      pdfUrl: pdf.pdfUrl,
      pageCount: pdf.pageCount,
      status: pdf.status,
    });
    setPdfDialogOpen(true);
  };

  const submitPdf = async (values: PdfFormValues) => {
    if (!selectedModel) return;
    try {
      const normalizedUrl = normalizeOnlinePdfUrl(values.pdfUrl);
      const fileName = extractPdfFileName(
        normalizedUrl,
        editingPdf?.fileName || `${selectedModel.id}_fault.pdf`
      );

      if (editingPdf) {
        await repositories.faultFindings.updatePdf(editingPdf.id, {
          title: values.title,
          description: values.description,
          pageCount: values.pageCount,
          status: values.status,
          pdfUrl: normalizedUrl,
          fileName,
        });
        toast.success('Fault-finding PDF updated');
      } else {
        await repositories.faultFindings.createPdf({
          modelId: selectedModel.id,
          title: values.title,
          description: values.description,
          pdfUrl: normalizedUrl,
          storagePath: `external/${selectedModel.id}`,
          fileName,
          pageCount: values.pageCount,
          status: values.status,
        });
        toast.success('Fault-finding PDF added');
      }

      setPdfDialogOpen(false);
      await loadPdfs(selectedModel.id);
      if (selectedBrand) {
        await loadModels(selectedBrand.id, selectedModel.id);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save PDF.');
    }
  };

  const togglePdfStatus = async (pdf: FaultPdf) => {
    const nextStatus = pdf.status === 'enabled' ? 'disabled' : 'enabled';
    try {
      await repositories.faultFindings.updatePdf(pdf.id, { status: nextStatus });
      toast.success(`PDF ${nextStatus}`);
      if (selectedModel) await loadPdfs(selectedModel.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const confirmDeletePdf = async () => {
    if (!deletePdfTarget || !selectedModel) return;
    setDeleteLoading(true);
    try {
      await repositories.faultFindings.deletePdf(deletePdfTarget.id);
      toast.success('Fault-finding PDF deleted');
      setDeletePdfTarget(null);
      await loadPdfs(selectedModel.id);
      if (selectedBrand) {
        await loadModels(selectedBrand.id, selectedModel.id);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Fault Findings (Brand → Model → PDFs)
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage mobile manufacturers, device models, and online fault-finding PDFs mirrored directly into the Android Student App’s Fault Findings tab.
          </p>
        </div>
        <Button onClick={openCreateBrand}>
          <Plus className="h-4 w-4" />
          Add Mobile Brand
        </Button>
      </div>

      {/* Breadcrumb Flow Indicator */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-white px-4 py-3 text-xs font-medium text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
          <Smartphone className="h-3.5 w-3.5" />
          1. Brand ({selectedBrand?.name ?? 'Select'})
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
          <Cpu className="h-3.5 w-3.5 text-primary" />
          2. Model ({selectedModel?.name ?? 'Select'})
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
          <FileText className="h-3.5 w-3.5 text-rose-600" />
          3. Fault PDFs ({pdfs.length})
        </span>
      </div>

      {isLoadingBrands ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Column 1: Mobile Brands */}
          <Card className="lg:col-span-4 flex flex-col">
            <CardHeader className="border-b border-border pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">1. Mobile Brands</CardTitle>
                <Button size="sm" variant="outline" onClick={openCreateBrand}>
                  <Plus className="h-3.5 w-3.5" />
                  Brand
                </Button>
              </div>
              <div className="relative mt-2">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={brandSearch}
                  onChange={(e) => setBrandSearch(e.target.value)}
                  placeholder="Search brands…"
                  className="h-9 pl-8 text-xs"
                />
              </div>
            </CardHeader>
            <CardContent className="flex-1 space-y-2 p-3 max-h-[560px] overflow-y-auto">
              {filteredBrands.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  No brands match your search.
                </p>
              ) : (
                filteredBrands.map((brand) => {
                  const active = selectedBrand?.id === brand.id;
                  return (
                    <div
                      key={brand.id}
                      onClick={() => setSelectedBrand(brand)}
                      className={cn(
                        'group flex items-center justify-between gap-2 rounded-xl border p-3 transition-all cursor-pointer',
                        active
                          ? 'border-blue-500 bg-blue-50/70 shadow-2xs'
                          : 'border-border bg-white hover:bg-slate-50'
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-8 w-8 shrink-0 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                          style={{ backgroundColor: brand.accentColorHex || '#0F3D6E' }}
                        >
                          {brand.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {brand.name}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {brand.modelCount ?? 0} models • {brand.tagline}
                          </p>
                        </div>
                      </div>
                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0"
                          onClick={() => openEditBrand(brand)}
                          title="Edit brand"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0"
                          onClick={() => setDeleteBrandTarget(brand)}
                          title="Delete brand"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Column 2: Mobile Models */}
          <Card className="lg:col-span-4 flex flex-col">
            <CardHeader className="border-b border-border pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base truncate">
                  2. {selectedBrand ? `${selectedBrand.name} Models` : 'Mobile Models'}
                </CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!selectedBrand}
                  onClick={openCreateModel}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Model
                </Button>
              </div>
              <div className="relative mt-2">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={modelSearch}
                  onChange={(e) => setModelSearch(e.target.value)}
                  placeholder="Search models or chipset…"
                  className="h-9 pl-8 text-xs"
                />
              </div>
            </CardHeader>
            <CardContent className="flex-1 space-y-2 p-3 max-h-[560px] overflow-y-auto">
              {!selectedBrand ? (
                <p className="py-10 text-center text-xs text-muted-foreground">
                  Select a mobile brand first.
                </p>
              ) : isLoadingModels ? (
                <p className="py-10 text-center text-xs text-muted-foreground">
                  Loading models…
                </p>
              ) : filteredModels.length === 0 ? (
                <EmptyState
                  icon={Cpu}
                  title="No models yet"
                  description={`Add device models under ${selectedBrand.name}.`}
                  action={
                    <Button size="sm" onClick={openCreateModel}>
                      <Plus className="h-3.5 w-3.5" />
                      Add Model
                    </Button>
                  }
                />
              ) : (
                filteredModels.map((model) => {
                  const active = selectedModel?.id === model.id;
                  return (
                    <div
                      key={model.id}
                      onClick={() => setSelectedModel(model)}
                      className={cn(
                        'flex items-start justify-between gap-2 rounded-xl border p-3 transition-all cursor-pointer',
                        active
                          ? 'border-blue-500 bg-blue-50/70 shadow-2xs'
                          : 'border-border bg-white hover:bg-slate-50'
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {model.name}
                          </p>
                          <Badge variant="info" className="text-[10px]">
                            {model.pdfCount ?? 0} PDFs
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] font-medium text-primary">
                          {model.seriesOrChipset}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                          {model.faultSummary}
                        </p>
                      </div>
                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0"
                          onClick={() => openEditModel(model)}
                          title="Edit model"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0"
                          onClick={() => setDeleteModelTarget(model)}
                          title="Delete model"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Column 3: Model Fault PDFs */}
          <Card className="lg:col-span-4 flex flex-col">
            <CardHeader className="border-b border-border pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base truncate">
                  3. {selectedModel ? `${selectedModel.name} PDFs` : 'Fault PDFs'}
                </CardTitle>
                <Button
                  size="sm"
                  disabled={!selectedModel}
                  onClick={openCreatePdf}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add PDF
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Add topic-wise schematic &amp; fault PDFs for the selected device model.
              </p>
            </CardHeader>
            <CardContent className="flex-1 space-y-3 p-3 max-h-[560px] overflow-y-auto">
              {!selectedModel ? (
                <p className="py-10 text-center text-xs text-muted-foreground">
                  Select a mobile model to view its fault-finding PDFs.
                </p>
              ) : isLoadingPdfs ? (
                <p className="py-10 text-center text-xs text-muted-foreground">
                  Loading fault PDFs…
                </p>
              ) : pdfs.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="No PDFs yet"
                  description={`Link fault-finding PDFs for ${selectedModel.name}.`}
                  action={
                    <Button size="sm" onClick={openCreatePdf}>
                      <Plus className="h-3.5 w-3.5" />
                      Add Fault PDF
                    </Button>
                  }
                />
              ) : (
                pdfs.map((pdf) => (
                  <div
                    key={pdf.id}
                    className="rounded-xl border border-border bg-white p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          {pdf.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                          {pdf.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePdfStatus(pdf)}
                        className="cursor-pointer shrink-0"
                      >
                        <StatusBadge status={pdf.status} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-[11px] text-muted-foreground">
                      <span className="truncate max-w-[160px]">
                        {pdf.pageCount} {pdf.pageCount === 1 ? 'Page' : 'Pages'}
                        {pdf.fileSizeBytes ? ` • ${formatFileSize(pdf.fileSizeBytes)}` : ''}
                      </span>
                      <div className="flex items-center gap-1">
                        <a
                          href={pdf.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-blue-50"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Open
                        </a>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0"
                          onClick={() => openEditPdf(pdf)}
                          title="Edit PDF"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0"
                          onClick={() => setDeletePdfTarget(pdf)}
                          title="Delete PDF"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Brand Modal */}
      <Dialog open={brandDialogOpen} onOpenChange={setBrandDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingBrand ? 'Edit Mobile Brand' : 'Add Mobile Brand'}
            </DialogTitle>
            <DialogDescription>
              Brand shown at Level 1 of Fault Findings in the student app.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={brandForm.handleSubmit(submitBrand)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="brand-name">Brand Name</Label>
              <Input
                id="brand-name"
                placeholder="e.g. Samsung, Apple, Xiaomi"
                {...brandForm.register('name')}
              />
              {brandForm.formState.errors.name ? (
                <p className="text-xs text-destructive">
                  {brandForm.formState.errors.name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="brand-tagline">Series / Tagline</Label>
              <Input
                id="brand-tagline"
                placeholder="e.g. Galaxy A, M, F & Flagship S Series"
                {...brandForm.register('tagline')}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="brand-color">Accent Color Hex</Label>
              <Input
                id="brand-color"
                placeholder="#1428A0"
                {...brandForm.register('accentColorHex')}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBrandDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={brandForm.formState.isSubmitting}>
                {editingBrand ? 'Save Brand' : 'Add Brand'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Model Modal */}
      <Dialog open={modelDialogOpen} onOpenChange={setModelDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingModel ? 'Edit Mobile Model' : `Add ${selectedBrand?.name ?? ''} Model`}
            </DialogTitle>
            <DialogDescription>
              Model shown at Level 2 under the selected mobile brand.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={modelForm.handleSubmit(submitModel)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="model-name">Model Name</Label>
              <Input
                id="model-name"
                placeholder="e.g. Galaxy A15"
                {...modelForm.register('name')}
              />
              {modelForm.formState.errors.name ? (
                <p className="text-xs text-destructive">
                  {modelForm.formState.errors.name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="model-chipset">Chipset / Model Number</Label>
              <Input
                id="model-chipset"
                placeholder="e.g. MediaTek Helio G99 • SM-A155F"
                {...modelForm.register('seriesOrChipset')}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="model-summary">Fault Summary</Label>
              <Textarea
                id="model-summary"
                rows={2}
                placeholder="e.g. Charging OVP, Sub-board FPC & Backlight Boost Faults"
                {...modelForm.register('faultSummary')}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModelDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={modelForm.formState.isSubmitting}>
                {editingModel ? 'Save Model' : 'Add Model'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* PDF Modal */}
      <Dialog open={pdfDialogOpen} onOpenChange={setPdfDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingPdf
                ? 'Edit Fault-Finding PDF'
                : `Add PDF for ${selectedModel?.name ?? 'Model'}`}
            </DialogTitle>
            <DialogDescription>
              Paste the hosted online PDF URL (or Google Drive share link). Students view this document inside the mobile app.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={pdfForm.handleSubmit(submitPdf)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fpdf-title">PDF Title</Label>
              <Input
                id="fpdf-title"
                placeholder="e.g. Galaxy A15 — Charging & Sub-Board FPC Faults"
                {...pdfForm.register('title')}
              />
              {pdfForm.formState.errors.title ? (
                <p className="text-xs text-destructive">
                  {pdfForm.formState.errors.title.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fpdf-desc">Description</Label>
              <Textarea
                id="fpdf-desc"
                rows={2}
                placeholder="Fault circuits, test points & diode drop values covered"
                {...pdfForm.register('description')}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fpdf-url">Online PDF URL</Label>
              <Input
                id="fpdf-url"
                placeholder="https://example.com/schematics/a15.pdf or Google Drive link"
                {...pdfForm.register('pdfUrl')}
              />
              {pdfForm.formState.errors.pdfUrl ? (
                <p className="text-xs text-destructive">
                  {pdfForm.formState.errors.pdfUrl.message}
                </p>
              ) : null}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fpdf-pages">Page Count</Label>
                <Input
                  id="fpdf-pages"
                  type="number"
                  min={1}
                  {...pdfForm.register('pageCount')}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={pdfForm.watch('status')}
                  onValueChange={(v: 'enabled' | 'disabled') =>
                    pdfForm.setValue('status', v)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="enabled">Enabled</SelectItem>
                    <SelectItem value="disabled">Disabled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPdfDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={pdfForm.formState.isSubmitting}>
                {editingPdf ? 'Save Changes' : 'Add Fault PDF'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteBrandTarget)}
        onOpenChange={(open) => !open && setDeleteBrandTarget(null)}
        title="Delete Mobile Brand?"
        description={`Deleting "${deleteBrandTarget?.name}" removes its models and fault-finding PDFs.`}
        confirmLabel="Delete Brand"
        isLoading={deleteLoading}
        onConfirm={confirmDeleteBrand}
      />

      <ConfirmDialog
        open={Boolean(deleteModelTarget)}
        onOpenChange={(open) => !open && setDeleteModelTarget(null)}
        title="Delete Mobile Model?"
        description={`Deleting "${deleteModelTarget?.name}" removes all fault PDFs linked to this model.`}
        confirmLabel="Delete Model"
        isLoading={deleteLoading}
        onConfirm={confirmDeleteModel}
      />

      <ConfirmDialog
        open={Boolean(deletePdfTarget)}
        onOpenChange={(open) => !open && setDeletePdfTarget(null)}
        title="Delete Fault-Finding PDF?"
        description={`Delete "${deletePdfTarget?.title}"? Students will no longer see it in Fault Findings.`}
        confirmLabel="Delete PDF"
        isLoading={deleteLoading}
        onConfirm={confirmDeletePdf}
      />
    </div>
  );
}
