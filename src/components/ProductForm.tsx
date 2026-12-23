"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { DEFAULT_CATEGORIES, TEMPLATES, suggestTemplate, type Template } from "@/lib/templates";
import { MAX_DESCRIPTION, MAX_IMAGE_BYTES, parseStock, type Field, type FieldErrors, type RawProduct } from "@/lib/validate";
import { ProductImage } from "./ProductImage";

type Row = { key: number; name: string; value: string; hint: string };
type Values = Omit<RawProduct, "specs">;

const EMPTY: RawProduct = {
  sku: "",
  name: "",
  price: "",
  finalPrice: "",
  stock: "0",
  description: "",
  category: "",
  image: "",
  specs: [],
};
const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif";
const FIELD_ORDER: Field[] = ["sku", "name", "category", "price", "finalPrice", "stock", "image", "description", "specs"];

const hints = new Map(TEMPLATES.flatMap((t) => t.fields));

type Props = { id: number | null; initial?: RawProduct; categories: string[] };

export function ProductForm({ id, initial = EMPTY, categories }: Props) {
  const router = useRouter();
  const nextKey = useRef(initial.specs.length);
  const [values, setValues] = useState<Values>(() => {
    const { specs: _specs, ...rest } = initial;
    return rest;
  });
  const [rows, setRows] = useState<Row[]>(() =>
    initial.specs.map((s, key) => ({ key, ...s, hint: hints.get(s.name) ?? "" })),
  );
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const set = (field: keyof Values, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    clearError(field);
  };
  const clearError = (field: Field) => setErrors((e) => ({ ...e, [field]: undefined }));

  function showErrors(found: FieldErrors) {
    setErrors(found);
    const first = FIELD_ORDER.find((f) => found[f]);
    if (first) {
      requestAnimationFrame(() => {
        const el = form.current?.querySelector<HTMLElement>(`[data-field="${first}"]`);
        el?.scrollIntoView({ block: "center" });
        el?.querySelector<HTMLElement>("input:not([type=file]), textarea")?.focus({ preventScroll: true });
      });
    }
  }

  function chooseFile(f: File | undefined) {
    if (!f) return;
    if (!ACCEPT.split(",").includes(f.type)) {
      setErrors((e) => ({ ...e, image: "Ese tipo de archivo no se acepta. Usa JPG, PNG, WEBP, GIF o AVIF." }));
    } else if (f.size > MAX_IMAGE_BYTES) {
      setErrors((e) => ({ ...e, image: "La imagen pesa más de 8 MB. Elige una más liviana." }));
    } else {
      setFile(f);
      clearError("image");
    }
  }

  function removeImage() {
    setFile(null);
    set("image", "");
  }

  function changeStock(step: number) {
    set("stock", String(Math.max(0, (parseStock(values.stock) ?? 0) + step)));
  }

  function editRow(key: number, change: Partial<Row>) {
    setRows((r) => r.map((row) => (row.key === key ? { ...row, ...change } : row)));
    clearError("specs");
  }

  function moveRow(index: number, step: number) {
    setRows((r) => {
      const to = index + step;
      if (to < 0 || to >= r.length) return r;
      const copy = [...r];
      [copy[index], copy[to]] = [copy[to], copy[index]];
      return copy;
    });
  }

  /** Agrega los campos de la plantilla. Lo ya escrito se conserva; solo se quitan filas vacías. */
  function applyTemplate(t: Template) {
    setRows((r) => {
      const kept = r.filter((row) => row.value.trim());
      const used = new Set(kept.map((row) => row.name.trim().toLowerCase()));
      const added = t.fields
        .filter(([name]) => !used.has(name.toLowerCase()))
        .map(([name, hint]) => ({ key: nextKey.current++, name, value: "", hint }));
      return [...kept, ...added];
    });
    clearError("specs");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setMessage("");
    const body = new FormData();
    body.set("data", JSON.stringify({ ...values, specs: rows.map(({ name, value }) => ({ name, value })) }));
    if (file) body.set("file", file);
    try {
      const res = await fetch(id === null ? "/api/products" : `/api/products/${id}`, {
        method: id === null ? "POST" : "PUT",
        body,
      });
      const json = await res.json();
      if (res.ok) {
        router.push(`/admin?ok=${id === null ? "creado" : "guardado"}`);
        router.refresh();
        return; // el botón sigue desactivado hasta cambiar de página
      }
      setMessage(json.message);
      showErrors(json.errors ?? {});
    } catch {
      setMessage("No hay conexión con la aplicación. Tus datos siguen aquí: revisa la conexión e intenta de nuevo.");
    }
    setSaving(false);
  }

  const suggested = suggestTemplate(values.name, values.category);
  const allCategories = [...new Set([...categories, ...DEFAULT_CATEGORIES])].sort((a, b) => a.localeCompare(b, "es"));
  const shownImage = preview || values.image;

  const inputProps = (field: keyof Values) => ({
    id: field,
    value: values[field],
    className: "input",
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });

  return (
    <form ref={form} onSubmit={submit} noValidate className="mx-auto max-w-3xl space-y-4 pb-24">
      <h1 className="text-3xl font-bold">{id === null ? "Nuevo producto" : "Editar producto"}</h1>

      <section className="card grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <FieldBox field="sku" label="Modelo / SKU" required error={errors.sku}>
          <input {...inputProps("sku")} autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={(e) => set("sku", e.target.value)} />
        </FieldBox>
        <FieldBox field="category" label="Categoría" error={errors.category}>
          <input {...inputProps("category")} list="categorias" autoComplete="off" onChange={(e) => set("category", e.target.value)} />
          <datalist id="categorias">
            {allCategories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </FieldBox>
        <FieldBox field="name" label="Nombre" required error={errors.name} wide>
          <input {...inputProps("name")} autoComplete="off" onChange={(e) => set("name", e.target.value)} />
        </FieldBox>
        <FieldBox field="price" label="Precio normal (Q)" required error={errors.price}>
          <input {...inputProps("price")} inputMode="decimal" autoComplete="off" placeholder="6899.00" onChange={(e) => set("price", e.target.value)} />
        </FieldBox>
        <FieldBox field="finalPrice" label="Precio final (Q), opcional" error={errors.finalPrice}>
          <input {...inputProps("finalPrice")} inputMode="decimal" autoComplete="off" placeholder="5999.00" onChange={(e) => set("finalPrice", e.target.value)} />
        </FieldBox>
        <FieldBox field="stock" label="Existencias" error={errors.stock}>
          <div className="flex gap-2">
            <button type="button" className="btn btn-light w-14 shrink-0 px-0 text-2xl" aria-label="Quitar una unidad" onClick={() => changeStock(-1)}>
              −
            </button>
            <input {...inputProps("stock")} className="input text-center font-semibold" inputMode="numeric" autoComplete="off" onChange={(e) => set("stock", e.target.value)} />
            <button type="button" className="btn btn-light w-14 shrink-0 px-0 text-2xl" aria-label="Agregar una unidad" onClick={() => changeStock(1)}>
              +
            </button>
          </div>
        </FieldBox>
      </section>

      <section className="card p-5 sm:p-6" data-field="image">
        <h2 className="text-xl font-bold">Imagen</h2>
        <div className="mt-3 flex flex-col gap-4 sm:flex-row">
          <ProductImage src={shownImage} alt="Vista previa" className="h-48 w-full shrink-0 rounded-xl ring-1 ring-gray-200 sm:w-48" />
          <div className="min-w-0 flex-1 space-y-3">
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              tabIndex={-1}
              aria-label="Archivo de imagen"
              onChange={(e) => {
                chooseFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-dark" onClick={() => fileInput.current?.click()}>
                Subir imagen
              </button>
              {shownImage && (
                <button type="button" className="btn btn-light text-red-700" onClick={removeImage}>
                  Quitar imagen
                </button>
              )}
            </div>
            <p className="text-base text-gray-600">{file ? `Elegida: ${file.name}` : "JPG, PNG, WEBP, GIF o AVIF. Máximo 8 MB."}</p>
            <label htmlFor="image" className="block font-semibold">
              O pega la dirección (URL) de una imagen
            </label>
            <input
              {...inputProps("image")}
              value={file || values.image.startsWith("/") ? "" : values.image}
              type="url"
              autoComplete="off"
              placeholder="https://…"
              onChange={(e) => {
                setFile(null);
                set("image", e.target.value);
              }}
            />
            <FieldError field="image" error={errors.image} />
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <FieldBox field="description" label="Descripción, opcional" error={errors.description}>
          <textarea {...inputProps("description")} rows={5} onChange={(e) => set("description", e.target.value)} />
          <p className={`mt-1 text-right text-base ${values.description.length > MAX_DESCRIPTION ? "font-semibold text-red-700" : "text-gray-600"}`}>
            {values.description.length} / {MAX_DESCRIPTION}
          </p>
        </FieldBox>
      </section>

      <section className="card p-5 sm:p-6" data-field="specs">
        <h2 className="text-xl font-bold">Especificaciones</h2>
        <p className="mt-1 text-base text-gray-700">Elige una plantilla y llena lo que aplique. Las filas sin valor no se guardan.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => applyTemplate(t)}
              className={`min-h-11 rounded-full px-4 text-base font-semibold ${
                t.id === suggested ? "bg-green-700 text-white hover:bg-green-800" : "bg-gray-100 text-gray-900 ring-1 ring-gray-300 ring-inset hover:bg-gray-200"
              }`}
            >
              {t.label}
              {t.id === suggested && " (sugerida)"}
            </button>
          ))}
        </div>

        <ul className="mt-4 space-y-3">
          {rows.map((row, i) => (
            <li key={row.key} className="flex flex-col gap-2 rounded-xl bg-gray-50 p-3 ring-1 ring-gray-200 sm:flex-row sm:items-center">
              <input
                value={row.name}
                onChange={(e) => editRow(row.key, { name: e.target.value })}
                aria-label={`Nombre de la especificación ${i + 1}`}
                placeholder="Nombre"
                className="input font-semibold sm:w-2/5"
              />
              <input
                value={row.value}
                onChange={(e) => editRow(row.key, { value: e.target.value })}
                aria-label={`Valor de la especificación ${i + 1}`}
                placeholder={row.hint ? `Ej.: ${row.hint}` : "Valor"}
                className="input sm:flex-1"
              />
              <div className="flex justify-end gap-1">
                <RowButton label={`Subir fila ${i + 1}`} disabled={i === 0} onClick={() => moveRow(i, -1)}>
                  ↑
                </RowButton>
                <RowButton label={`Bajar fila ${i + 1}`} disabled={i === rows.length - 1} onClick={() => moveRow(i, 1)}>
                  ↓
                </RowButton>
                <RowButton label={`Quitar fila ${i + 1}`} danger onClick={() => setRows((r) => r.filter((x) => x.key !== row.key))}>
                  ✕
                </RowButton>
              </div>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="btn btn-light mt-3"
          onClick={() => setRows((r) => [...r, { key: nextKey.current++, name: "", value: "", hint: "" }])}
        >
          + Agregar fila
        </button>
        <FieldError field="specs" error={errors.specs} />
      </section>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-gray-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-3xl">
          {message && (
            <p role="alert" className="mb-2 font-semibold text-red-700">
              {message}
            </p>
          )}
          <div className="flex gap-3">
            <Link href="/admin" className="btn btn-light">
              Cancelar
            </Link>
            <button type="submit" disabled={saving} className="btn btn-primary flex-1">
              {saving ? "Guardando…" : "Guardar producto"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

function FieldError({ field, error }: { field: Field; error?: string }) {
  if (!error) return null;
  return (
    <p id={`${field}-error`} className="mt-1.5 text-base font-semibold text-red-700">
      {error}
    </p>
  );
}

function FieldBox(props: { field: Field; label: string; required?: boolean; error?: string; wide?: boolean; children: ReactNode }) {
  return (
    <div data-field={props.field} className={props.wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={props.field} className="mb-1.5 block font-semibold">
        {props.label}
        {props.required && <span className="font-normal text-gray-600"> (obligatorio)</span>}
      </label>
      {props.children}
      <FieldError field={props.field} error={props.error} />
    </div>
  );
}

function RowButton(props: { label: string; disabled?: boolean; danger?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={props.label}
      disabled={props.disabled}
      onClick={props.onClick}
      className={`flex size-12 items-center justify-center rounded-xl bg-white text-xl font-bold ring-1 ring-gray-300 ring-inset hover:bg-gray-100 disabled:opacity-35 ${props.danger ? "text-red-700" : ""}`}
    >
      {props.children}
    </button>
  );
}
