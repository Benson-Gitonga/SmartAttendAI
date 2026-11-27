import { showToast } from '../../lib/toast';
import { features } from '../../lib/features';
import Drawer from './Drawer';
import { StudentDrawer, ImportDialog, AttendanceImportDialog } from './AdminStudents';
import { ArrowRightIcon, UserIcon, UsersIcon, CalendarIcon } from '../icons';

const classLabel = (c) => [c.grade, c.stream].filter(Boolean).join(' ') || 'Class';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * Adding students to one class, from the Classes page or the class's own page.
 * `step` is 'choose' (the three ways), 'one', 'csv' or 'attendance';
 * `onStep` moves between them, `onDone` runs after anything was saved.
 *
 * @param {{cls: object, classes?: object[], step: string, studentCount?: number,
 *          onStep: (step: string) => void, onClose: () => void, onDone: () => Promise<void>|void,
 *          onPrintCards?: (students: object[], title: string) => void}} props
 */
export default function AddStudents({ cls, classes, step, studentCount, onStep, onClose, onDone, onPrintCards }) {
  const list = classes?.length ? classes : [cls];
  const finish = async (message) => {
    onClose();
    showToast(message);
    await onDone?.();
  };

  if (step === 'one') {
    return (
      <StudentDrawer
        student={null}
        classes={list}
        defaultClassId={cls.classGroupId}
        onClose={onClose}
        onPrintCard={(st) => onPrintCards?.([st], `ID card: ${st.fullName}`)}
        onSaved={(_saved, message) => finish(message)}
      />
    );
  }
  if (step === 'csv') {
    return (
      <ImportDialog
        classes={list}
        fixedClass={cls}
        onClose={onClose}
        onImported={(created, c) => finish(`${plural(created.length, 'student')} added to ${classLabel(c)}`)}
      />
    );
  }
  if (step === 'attendance') {
    return (
      <AttendanceImportDialog
        classes={list}
        fixedClass={cls}
        onClose={onClose}
        onImported={(result, c) => {
          const parts = [`${plural(result.inserted, 'day')} of attendance added to ${classLabel(c)}`];
          if (result.enrolled) parts.push(plural(result.enrolled, 'new student'));
          if (result.skipped) parts.push(`${result.skipped} already marked, kept as they were`);
          return finish(parts.join(' · '));
        }}
      />
    );
  }

  const options = [
    { id: 'one', Icon: UserIcon, title: 'Add one student', text: 'Type their name, admission number and guardian’s phone. A card number is issued straight away.' },
    { id: 'csv', Icon: UsersIcon, title: 'Import a class list', text: 'A CSV file with one student per row: Name, and optionally Admission No, Guardian Phone and Guardian Email.' },
  ];
  if (features.attendanceImport) {
    options.push({ id: 'attendance', Icon: CalendarIcon, title: 'Import past attendance', text: 'A CSV of earlier registers, so risk alerts start straight away. Students not yet in the class are added.' });
  }
  const count = studentCount ?? cls.studentCount ?? 0;
  return (
    <Drawer
      title={`Add students to ${classLabel(cls)}`}
      subtitle={`${plural(count, 'student')} in the class now`}
      onClose={onClose}
      footer={<button type="button" className="sys-btn sys-btn--secondary" onClick={onClose}>Cancel</button>}
    >
      <div className="ad-pick">
        {options.map(({ id, Icon, title, text }) => (
          <button key={id} type="button" className="ad-pick__opt" onClick={() => onStep(id)}>
            <span className="ad-pick__icon" aria-hidden="true"><Icon size={18} /></span>
            <span className="ad-pick__text">
              <b>{title}</b>
              <span>{text}</span>
            </span>
            <ArrowRightIcon size={16} className="ad-pick__go" aria-hidden="true" />
          </button>
        ))}
      </div>
    </Drawer>
  );
}
