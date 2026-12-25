import { AttendancePage } from './pages/AttendancePage';
import { t } from './i18n';
import { Fragment, useState, type ReactNode } from 'react';
import { api, type Session } from './api';
import { AdminPage } from './components/AdminPage';
import { AppShell } from './components/AppShell';
import { SignUpCall } from './components/GuestBanner';
import { PasskeySuggestion } from './components/PasskeySuggestion';
import { Profile } from './components/Profile';
import { GuestDataDelete } from './components/GuestDataDelete';
import { SearchPalette } from './components/SearchPalette';
import { useQuickVersion } from './quickEvents';
import { ExamsPage } from './pages/ExamsPage';
import { GradeCalcPage } from './pages/GradeCalcPage';
import { GraduationPage } from './pages/GraduationPage';
import { OverviewPage } from './pages/OverviewPage';
import { SemestersPage } from './pages/SemestersPage';
import { SettingsPage } from './pages/SettingsPage';
import { SimulationPage } from './pages/SimulationPage';
import { TargetPage } from './pages/TargetPage';
import { usePlanData } from './planData';
import { navigate, useRoute, type Route } from './routes';
import type { Plan } from './types';
import { TrackView } from './components/TrackView';
import { ChooseProgram, ChooseStart, LoadingSkeleton } from './pages/shared';

interface SignedInProps {
  session: Session;
  onPasswordChanged: (fresh: Session) => void;
  onLogout: () => void;
  onLogoutAll: () => Promise<void>;
  /** Doğrulama sonrası ilk girişte passkey önerisi gösterilsin mi. */
  suggestPasskey: boolean;
  onCloseSuggestion: () => void;
  /** Hesap ya da misafir verisi silindi. */
  onGone: () => void;
}

/** Giriş yapılmışken: menülü çerçeve ve adrese göre sayfa. */
export default function SignedIn(props: SignedInProps) {
  const { session, onPasswordChanged, onLogout, onLogoutAll, suggestPasskey, onCloseSuggestion } = props;
  const route = useRoute();
  const { plan, error, me, setMe } = usePlanData();
  const [justChose, setJustChose] = useState(false);
  const [newPlan, setNewPlan] = useState(false);
  const quickVersion = useQuickVersion();

  function page(route: Route): ReactNode {
    if (route === 'profile' && session.guest) {
      return (
        <div className="flex max-w-xl flex-col gap-5">
          <SignUpCall text={t('Hesap ayarları için ücretsiz kayıt ol. Şimdiye kadar girdiğin notlar yeni hesabına taşınır.')} />
          <GuestDataDelete onDelete={props.onGone} />
        </div>
      );
    }
    if (route === 'profile') {
      return (
        <Profile
          email={session.email}
          displayName={me?.displayName}
          onSaveName={async (name) => setMe(await api.updateProfile(name))}
          onChangePassword={async (current, next) => onPasswordChanged(await api.changePassword(current, next, session.remember !== false))}
          onLogout={onLogout}
          onLogoutAll={onLogoutAll}
          isAdmin={me?.admin}
          onDeleted={props.onGone}
        />
      );
    }
    if (route === 'admin') return <AdminPage />;
    if (plan === undefined) {
      return error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : (
        <LoadingSkeleton />
      );
    }
    if (plan === null) return (
      <ChooseProgram
        onChosen={() => {
          setJustChose(true);
          setNewPlan(true);
        }}
      />
    );
    if (justChose) {
      return (
        <ChooseStart
          onPick={(next) => {
            setJustChose(false);
            navigate(next);
          }}
        />
      );
    }
    return planPage(route, plan);
  }

  return (
    <AppShell route={route} search={<SearchPalette />} autoTour={newPlan} onAutoTourHandled={() => setNewPlan(false)}>
      <TrackView page={route} />
      {suggestPasskey && <PasskeySuggestion onClose={onCloseSuggestion} />}
      <Fragment key={quickVersion}>{page(route)}</Fragment>
    </AppShell>
  );
}

function planPage(route: Route, plan: Plan): ReactNode {
  switch (route) {
    case 'semesters':
      return <SemestersPage plan={plan} />;
    case 'target':
      return <TargetPage plan={plan} />;
    case 'simulation':
      return <SimulationPage plan={plan} />;
    case 'attendance':
      return <AttendancePage />;
    case 'exams':
      return <ExamsPage plan={plan} />;
    case 'gradeCalc':
      return <GradeCalcPage plan={plan} />;
    case 'graduation':
      return <GraduationPage plan={plan} />;
    case 'transcript':
      return <SemestersPage plan={plan} transcriptOpen />;
    case 'settings':
      return <SettingsPage plan={plan} />;
    default:
      return <OverviewPage plan={plan} />;
  }
}

