import React, { useState } from 'react';
import { BookOpenCheck, Scale, Sparkles } from 'lucide-react';
import {
  MINEDEC_2026_NORMATIVA,
  SCALE_CRITERIA,
  SKILLS,
} from '../data/seedData';
import { SkillCategory } from '../types';

const CATEGORIES: Array<{ id: 'Todas' | SkillCategory; label: string }> = [
  { id: 'Todas', label: 'Todas las habilidades (9)' },
  { id: 'Cognitivas', label: 'Cognitivas (4)' },
  { id: 'Sociales', label: 'Sociales (4)' },
  { id: 'Emocionales', label: 'Emocionales (1)' },
];

export const DatosView: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | SkillCategory>('Todas');

  const filteredSkills =
    selectedCategory === 'Todas'
      ? SKILLS
      : SKILLS.filter((s) => s.category === selectedCategory);

  return (
    <div className="space-y-10">
      {/* Editorial Hero Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="text-xs font-medium text-slate-500 flex flex-wrap items-center gap-2">
              <span>Unidad Educativa Andes College</span>
              <span aria-hidden="true">·</span>
              <span>Año Lectivo 2026–2027</span>
              <span aria-hidden="true">·</span>
              <span>Guía Informativa</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight text-balance">
              Marco Normativo y Rúbrica de Evaluación del Comportamiento
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
              Esta matriz orienta la valoración formativa del desarrollo socioemocional y la
              convivencia escolar en conformidad con el{' '}
              <strong className="font-semibold text-slate-900">
                {MINEDEC_2026_NORMATIVA.acuerdo}
              </strong>{' '}
              del Ministerio de Educación, Deporte y Cultura del Ecuador.
            </p>

            <div className="pt-2 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600">
              <span>
                <strong className="text-slate-900">Emisión:</strong>{' '}
                {MINEDEC_2026_NORMATIVA.fechaEmision}
              </span>
              <span>
                <strong className="text-slate-900">Vigencia:</strong>{' '}
                {MINEDEC_2026_NORMATIVA.vigencia}
              </span>
            </div>
          </div>

          {/* Right concise compliance summary */}
          <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#133A7C]">
              <Scale className="w-4 h-4 shrink-0" />
              <span>Adaptación MINEDEC 00082-A-2026</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {MINEDEC_2026_NORMATIVA.deroga}. El comportamiento se evalúa mediante{' '}
              <strong className="text-slate-900">descripción cualitativa</strong> de
              habilidades para la vida y{' '}
              <strong className="text-slate-900">
                nunca reduce notas académicas ni afecta la promoción
              </strong>
              .
            </p>
            <div className="pt-2 border-t border-slate-200 space-y-1.5">
              {MINEDEC_2026_NORMATIVA.estandares.map((std) => (
                <p key={std} className="text-[11px] text-slate-500 leading-snug">
                  {std}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4 Regulatory Pillars */}
      <section aria-labelledby="pilares-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="pilares-heading" className="font-display text-lg sm:text-xl font-bold text-slate-900">
            01. Lineamientos del Acuerdo MINEDEC-00082-A-2026
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MINEDEC_2026_NORMATIVA.pilares.map((pilar, idx) => (
            <article
              key={pilar.titulo}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <span className="font-mono text-xs font-semibold text-[#133A7C] tabular-nums">
                  0{idx + 1}
                </span>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  {pilar.titulo}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {pilar.detalle}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 9 Skills Matrix */}
      <section aria-labelledby="habilidades-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="habilidades-heading"
              className="font-display text-lg sm:text-xl font-bold text-slate-900"
            >
              02. Matriz de Habilidades y Objetivos Evaluados
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Nueve criterios observables organizados en dimensiones cognitivas, sociales y emocionales.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filtrar por categoría de habilidad"
            className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg overflow-x-auto"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#133A7C] shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Table / Mobile Cards */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-5 w-40">Dimensión</th>
                  <th className="py-3.5 px-5 w-64">Habilidad</th>
                  <th className="py-3.5 px-5">Objetivo de Observación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredSkills.map((skill) => (
                  <tr key={skill.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5 text-xs font-medium text-slate-500">
                      {skill.category}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {skill.name}
                    </td>
                    <td className="py-3.5 px-5 text-slate-600 leading-relaxed">
                      {skill.objective}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-200">
            {filteredSkills.map((skill) => (
              <div key={skill.id} className="p-4 space-y-1.5">
                <div className="text-xs text-slate-500 font-medium">
                  {skill.category}
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  {skill.name}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {skill.objective}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Scale 1-4 -> N, O, F, S */}
      <section aria-labelledby="escala-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="escala-heading"
            className="font-display text-lg sm:text-xl font-bold text-slate-900"
          >
            03. Escala de Valoración Numérica y Equivalencia Cualitativa
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Al ingresar valores del 1 al 4 en la hoja de calificación, la aplicación asigna automáticamente el indicador y descripción cualitativa.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SCALE_CRITERIA.map((item) => {
            const accentClass =
              item.valor === 4
                ? 'text-[#4D7C0F]'
                : item.valor === 3
                ? 'text-[#133A7C]'
                : item.valor === 2
                ? 'text-[#B45309]'
                : 'text-rose-700';

            return (
              <div
                key={item.valor}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-baseline justify-between">
                  <span className={`font-mono text-2xl font-bold tabular-nums ${accentClass}`}>
                    {item.valor}
                  </span>
                  <span className={`font-mono text-sm font-bold ${accentClass}`}>
                    {item.indicador} · {item.label}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.criterio}
                </p>
              </div>
            );
          })}
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <BookOpenCheck className="w-5 h-5 text-[#133A7C] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-sm font-semibold text-slate-900">
                Conversión en el Consolidado Institucional
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                El promedio de las asignaturas en escala 1–4 se expresa también en equivalencia cuantitativa de referencia (hasta 10) y cualitativa (A+, A-, B+, B-, C+, C-, D+, D-) únicamente para seguimiento formativo de tutoría y consejería estudiantil.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 shrink-0 font-mono tabular-nums">
            <Sparkles className="w-4 h-4 text-[#5B8C15]" />
            <span>MINEDEC-00082-A · 2026</span>
          </div>
        </div>
      </section>
    </div>
  );
};
