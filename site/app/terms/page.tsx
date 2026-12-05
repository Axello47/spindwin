import type { Metadata } from 'next';
import Link from 'next/link';
import { Legal } from '@/components/Legal';
import { GITHUB_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Terms and Conditions · Spindwin',
  description: 'The terms for using Spindwin, the free day planner for Windows, during the public beta.',
};

type Section = { id: string; title: string; body: React.ReactNode };

const SECTIONS: Section[] = [
  {
    id: 'agreement', title: 'Agreeing to these terms',
    body: (
      <>
        <p>These Terms and Conditions (“Terms”) are an agreement between you and Spindwin (“Spindwin”, “we”, “us”) about your use of the Spindwin apps for Windows and Android, this website, and the online service that syncs your data (together, the “Service”).</p>
        <p>By downloading, installing, opening or creating an account in Spindwin, you confirm that you have read these Terms and the <Link href="/privacy">Privacy Policy</Link> and agree to them. If you don’t agree, don’t use the Service and uninstall the app.</p>
      </>
    ),
  },
  {
    id: 'beta', title: 'Spindwin is in beta',
    body: (
      <>
        <p>Spindwin is currently released as <b>beta software</b>. That means:</p>
        <ul>
          <li>Features can change, move or be removed without notice while we learn what works.</li>
          <li>You may run into bugs, slowdowns, sync conflicts or, in rare cases, lost data. Keep anything critical, such as exams, flights, medical appointments or payment deadlines, recorded somewhere else as well.</li>
          <li>We may reset beta data, limit who can sign up, or pause the online service for maintenance.</li>
          <li>Reminders and alarms are not guaranteed to fire on time, or at all (see section 10).</li>
        </ul>
        <p>Using the beta is voluntary. You use it understanding these limits.</p>
      </>
    ),
  },
  {
    id: 'eligibility', title: 'Who can use Spindwin',
    body: (
      <>
        <p>You must be at least 13 years old, or the minimum age required to use online services without parental consent in your country if that’s higher. If you are under 18, you confirm a parent or guardian has agreed to these Terms on your behalf.</p>
        <p>You may not use Spindwin if you are barred from doing so under the laws that apply to you.</p>
      </>
    ),
  },
  {
    id: 'accounts', title: 'Your account and its security',
    body: (
      <>
        <p>You can use Spindwin as a guest; in that case your data stays only on your device. To sync between devices you need an account, created with an email address and password or by signing in with Google.</p>
        <ul>
          <li>Give accurate information and use an email address you control.</li>
          <li>Keep your password secret and don’t share your account. You are responsible for activity that happens under it.</li>
          <li>Tell us right away if you think someone else has accessed your account.</li>
          <li>One person, one account. Accounts may not be sold or transferred.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'usernames', title: 'Usernames',
    body: (
      <p>Usernames are unique. Don’t pick one that impersonates another person, brand or organisation, that is hateful, sexual or offensive, or that infringes someone else’s rights. We may change or reclaim a username that breaks this rule, or one that is clearly being held only to stop others from using it.</p>
    ),
  },
  {
    id: 'licence', title: 'Your licence to use the app',
    body: (
      <>
        <p>Spindwin is free. Subject to these Terms, we give you a personal, non-exclusive, non-transferable, revocable licence to download, install and use the Spindwin apps on devices you own or control, for your own personal or work planning.</p>
        <p>The source code is published on <a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub</a> so anyone can see how it works. Being able to read the code does not by itself grant you a licence to copy, redistribute or sell it; any such rights come only from a licence file published in that repository.</p>
        <p>The Spindwin name, logo and site design belong to us. Don’t use them in a way that suggests we endorse you or your product.</p>
      </>
    ),
  },
  {
    id: 'downloads', title: 'Downloads and installation',
    body: (
      <>
        <p>Only download Spindwin from this website or the official GitHub releases page. Copies from anywhere else may have been modified and could be unsafe; we are not responsible for them.</p>
        <p>During the beta the Windows installer is not yet signed with a paid code-signing certificate, so Windows SmartScreen may show a warning the first time you run it. The installer installs Spindwin for your user account only and does not need administrator rights.</p>
      </>
    ),
  },
  {
    id: 'content', title: 'Your content',
    body: (
      <>
        <p>The events, tasks, notes, timers, subscriptions and other information you put into Spindwin (“Your Content”) remain yours. We don’t claim ownership of it and we don’t sell it.</p>
        <p>To run the Service, you allow us to store, copy, process and transmit Your Content only as needed to save it, sync it between your devices, back it up and show it back to you. This permission ends when you delete the content or your account, except for copies in short-lived backups that are deleted on their normal schedule.</p>
        <p>You are responsible for Your Content and confirm you have the right to store it. Don’t store information you are not allowed to keep, such as other people’s passwords or card numbers.</p>
      </>
    ),
  },
  {
    id: 'acceptable-use', title: 'Acceptable use',
    body: (
      <>
        <p>When using Spindwin, you agree not to:</p>
        <ul>
          <li>break any law, or use the Service to harass, threaten or harm anyone;</li>
          <li>try to access other users’ accounts or data, or bypass security or rate limits;</li>
          <li>probe, scan, overload or disrupt our servers, or use bots or scripts to create accounts or flood the Service;</li>
          <li>reverse-engineer the online service to attack it, or distribute modified versions of the app presented as the official Spindwin;</li>
          <li>upload malware or anything designed to damage devices or data.</li>
        </ul>
        <p>Found a security problem? Please report it privately through GitHub instead of exploiting it. Good-faith reports are welcome.</p>
      </>
    ),
  },
  {
    id: 'reminders', title: 'Reminders, alarms and subscription tracking',
    body: (
      <>
        <p>Spindwin sends check-ins and reminders, plays alarms when events or timed tasks end, and estimates when your subscriptions renew. These features are there to help, <b>not to guarantee</b> anything:</p>
        <ul>
          <li>Notifications and sounds depend on your device. They can be delayed or silenced by Do Not Disturb, battery saving, muted volume, closed apps, or system settings outside our control. Alarms only play while Spindwin is running.</li>
          <li>Renewal dates, trial end dates and prices are calculated from what you enter. If those details are wrong or the provider changes them, Spindwin’s dates will be wrong too.</li>
          <li>Spindwin does not cancel, pause or pay for any subscription. You are responsible for managing each subscription directly with its provider and for any charges they make.</li>
        </ul>
        <p>You remain responsible for your own schedule, deadlines and payments.</p>
      </>
    ),
  },
  {
    id: 'third-parties', title: 'Third-party services and brands',
    body: (
      <>
        <p>Spindwin relies on other companies to work, including Supabase (database and sign-in), Google (optional Google sign-in), Vercel (this website) and GitHub (downloads). Their own terms and privacy policies apply to how they handle the data they process for us.</p>
        <p>Spindwin shows the names and logos of services such as Netflix, Spotify and others only so you can recognise your own subscriptions. Those names and logos belong to their owners. Spindwin is not affiliated with, endorsed by or sponsored by any of them.</p>
      </>
    ),
  },
  {
    id: 'updates', title: 'Updates and availability',
    body: (
      <p>We may release updates that fix bugs, add or remove features, or change how the app works. Some updates may be required to keep syncing. We try to keep the online service available but don’t promise it will be uninterrupted, error-free or available in every country, and we may stop offering parts of it. If we decide to shut Spindwin down entirely, we will give reasonable notice so you can export or copy your data.</p>
    ),
  },
  {
    id: 'feedback', title: 'Feedback',
    body: (
      <p>Beta feedback is what shapes Spindwin. If you send us ideas, bug reports or suggestions, you allow us to use them to improve the Service without owing you anything. We won’t publish your name with your feedback without asking.</p>
    ),
  },
  {
    id: 'privacy', title: 'Privacy',
    body: (
      <p>How we collect and use personal information is explained in the <Link href="/privacy">Privacy Policy</Link>, which is part of these Terms. In short: we keep only what the app needs to work, we never sell your data, and you can delete everything at any time.</p>
    ),
  },
  {
    id: 'ending', title: 'Ending your use, suspension and deletion',
    body: (
      <>
        <p>You can stop using Spindwin at any time. To delete your account and all synced data, go to <b>Settings → Account → Delete account</b> in the app. Deletion removes your data from our database immediately and cannot be undone. Uninstalling the app removes local guest data from that device.</p>
        <p>We may suspend or close an account, with notice where reasonable, if it breaks these Terms, puts other users or the Service at risk, or if we are required to by law. Sections 8, 16, 17, 18, 19 and 21 continue to apply after your use ends.</p>
      </>
    ),
  },
  {
    id: 'warranty', title: 'No warranties',
    body: (
      <p>The Service is provided <b>“as is” and “as available”</b>, especially during the beta. To the fullest extent the law allows, we disclaim all warranties, express or implied, including that the Service will be accurate, reliable, secure, error-free, or fit for a particular purpose, and that your data will never be lost. Some countries don’t allow certain warranties to be excluded, so parts of this section may not apply to you.</p>
    ),
  },
  {
    id: 'liability', title: 'Limitation of liability',
    body: (
      <>
        <p>To the fullest extent the law allows, Spindwin and the people who build it will not be liable for any indirect, incidental, special or consequential loss, including missed appointments, exams, shifts or deadlines, subscription charges, lost profits, or lost or corrupted data, arising from your use of, or inability to use, the Service.</p>
        <p>Because Spindwin is free, our total liability for any claim relating to the Service is limited to the greater of the amount you paid us in the last twelve months (zero, for a free app) or USD 10.</p>
        <p>Nothing in these Terms limits liability that cannot be limited by law, such as liability for fraud, or your rights as a consumer under mandatory local law.</p>
      </>
    ),
  },
  {
    id: 'indemnity', title: 'Your responsibility to us',
    body: (
      <p>If you break these Terms or the law while using Spindwin, and that leads to a claim against us by someone else, you agree to cover the reasonable costs that result, to the extent the law allows.</p>
    ),
  },
  {
    id: 'law', title: 'Governing law and disputes',
    body: (
      <p>These Terms are governed by the laws of the country where Spindwin’s operator is established, without regard to conflict-of-law rules. Before starting any formal dispute, please contact us so we can try to resolve it informally. If you are a consumer, you keep any protections and the right to bring claims in your local courts that your local law gives you.</p>
    ),
  },
  {
    id: 'changes', title: 'Changes to these terms',
    body: (
      <p>We may update these Terms as Spindwin grows, for example when the beta ends or when the Android app launches. We’ll change the date at the top and, for important changes, tell you in the app or on this page before they take effect. If you keep using Spindwin after that, you accept the updated Terms. If you don’t, stop using the Service and delete your account.</p>
    ),
  },
  {
    id: 'general', title: 'General',
    body: (
      <p>If any part of these Terms is found unenforceable, the rest stays in effect. If we don’t enforce a right straight away, we haven’t given it up. You may not transfer your rights under these Terms; we may transfer ours if Spindwin is reorganised or taken over, with these Terms continuing to protect you. These Terms and the Privacy Policy are the whole agreement between you and us about the Service.</p>
    ),
  },
  {
    id: 'contact', title: 'Contact',
    body: (
      <p>Questions about these Terms, a problem with your account, or a security report? Open an issue on the <a href={`${GITHUB_URL}/issues`} target="_blank" rel="noreferrer">Spindwin GitHub repository</a>. For anything private, say so in the issue and we’ll move the conversation somewhere private.</p>
    ),
  },
];

export default function Terms() {
  return (
    <Legal
      title="Terms and Conditions"
      updated="December 5, 2026"
      summary={
        <ul>
          <li>Spindwin is <b>free</b> and currently in <b>beta</b>: expect bugs and keep critical dates somewhere else too.</li>
          <li>Your plans are <b>yours</b>. We store them only to sync them, never sell them, and you can delete everything any time.</li>
          <li>Reminders, alarms and renewal dates <b>help but aren’t guaranteed</b>. You still manage your own subscriptions.</li>
          <li>Don’t abuse the service, other users or their data.</li>
        </ul>
      }
      toc={SECTIONS.map(({ id, title }) => ({ id, title }))}
    >
      {SECTIONS.map((s, i) => (
        <section key={s.id} id={s.id} className="legal-sec">
          <h2><span className="legal-num">{i + 1}.</span> {s.title}</h2>
          {s.body}
        </section>
      ))}
    </Legal>
  );
}
