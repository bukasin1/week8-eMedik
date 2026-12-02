import type { MedicalReport, TestResult } from '@emedik/shared';
import { Badge } from '@/components/ui/badge';
import { bmi, formatDate, titleCase } from '@/lib/utils';

const resultTone = (r: TestResult) =>
  r === 'POSITIVE' ? 'danger' : r === 'NEGATIVE' ? 'success' : 'neutral';

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-slate-900">{value}</dd>
    </div>
  );
}

export function ReportCard({ report }: { report: MedicalReport }) {
  return (
    <article className="px-5 py-5" data-testid="report-card">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-medium">Medical report · {formatDate(report.createdAt)}</h3>
        <span className="text-sm text-slate-500">{report.hospital.name}</span>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        <Metric label="Weight" value={`${report.weightKg} kg`} />
        <Metric label="Height" value={`${report.heightCm} cm`} />
        <Metric label="BMI" value={bmi(report.weightKg, report.heightCm)} />
        <Metric label="Blood pressure" value={`${report.bloodPressure} mmHg`} />
        <Metric label="Blood group" value={report.bloodGroup} />
        <Metric label="Genotype" value={report.genotype} />
        <Metric
          label="HIV"
          value={<Badge tone={resultTone(report.hivStatus)}>{titleCase(report.hivStatus)}</Badge>}
        />
        <Metric
          label="Hepatitis"
          value={
            <Badge tone={resultTone(report.hepatitisStatus)}>
              {titleCase(report.hepatitisStatus)}
            </Badge>
          }
        />
      </dl>
      {report.notes && (
        <p className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">
          {report.notes}
        </p>
      )}
    </article>
  );
}
