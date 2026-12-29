import Legal from '../components/Legal';

export default function Privacy() {
  return (
    <Legal title="Privacy Policy" updated="December 29, 2026">
      <p>SAYIT AI (&ldquo;we&rdquo;, &ldquo;us&rdquo;) helps you hear how to say a sentence before you say it. This policy explains what information we collect at sayitai.tech, why, and the choices you have. Questions: <a href="mailto:support@sayitai.tech">support@sayitai.tech</a>.</p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Account details:</b> your name and email address, and a password (stored only in scrambled, hashed form). If you sign in with Google, we receive your name and email address from Google. Nothing else.</li>
        <li><b>What you type:</b> the sentences you ask us to voice, the context we detect, and the audio we generate for them.</li>
        <li><b>Usage:</b> how much voice you have used (so we can apply your free sentences and daily allowance), and general topics of interest (for example &ldquo;interview&rdquo; or &ldquo;dating&rdquo;), never your sentences.</li>
        <li><b>Payments:</b> subscriptions and extra minutes are paid through Stripe. Stripe collects your card details. We never see or store them. We receive your payment status and email.</li>
        <li><b>Technical data:</b> your IP address and basic device information, used for security and to prevent abuse, and anonymous website statistics.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To create your voice audio and to run your account, plan and allowance.</li>
        <li>To send account emails (welcome, receipts, important notices).</li>
        <li>To send tips and offers, only if you agreed to receive them. Every such email has an unsubscribe link.</li>
        <li>To keep the service secure, fix problems and improve it.</li>
      </ul>
      <p>We do not sell your personal information, and we do not use it for advertising.</p>

      <h2>Who processes your data for us</h2>
      <p>To provide the service, we use trusted providers: ElevenLabs (creates the voice audio), OpenAI (analyzes your sentence), Stripe (payments), Google (optional sign-in), Hostinger (email delivery) and Yandex Metrica (website statistics). The sentence you type is sent to the voice and analysis providers so they can do their work. Generated audio may be kept on our server so that replays are instant and free.</p>

      <h2>Information we receive from Google</h2>
      <p>If you choose &ldquo;Continue with Google&rdquo;, we receive only your email address and name, and use them only to create your account and sign you in. We do not share this information with anyone else. SAYIT AI&rsquo;s use and transfer of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>

      <h2>Cookies and local storage</h2>
      <p>We keep a sign-in token and a few preferences in your browser&rsquo;s local storage so you stay logged in and your text is not lost during sign-up or payment. Our statistics provider may set cookies to count visits.</p>

      <h2>How long we keep it</h2>
      <p>We keep your account information while your account is open and for as long as needed to provide the service and meet legal and accounting obligations.</p>

      <h2>Your choices</h2>
      <ul>
        <li>You can ask us to access, correct or delete your account and data at any time by emailing <a href="mailto:support@sayitai.tech">support@sayitai.tech</a>.</li>
        <li>You can stop tips and offers with the unsubscribe link in any such email.</li>
        <li>You can cancel a subscription in My Account.</li>
        <li>You can remove SAYIT AI&rsquo;s access to your Google account at any time in your Google account settings.</li>
      </ul>

      <h2>Children</h2>
      <p>SAYIT AI is not directed to children under 13, and we do not knowingly collect their information.</p>

      <h2>Security and changes</h2>
      <p>We protect your information with reasonable technical measures, but no online service can promise perfect security. If we change this policy, we will update the date above, and for important changes we will tell you by email or on the site.</p>

      <h2>Contact</h2>
      <p>SAYIT AI &middot; <a href="mailto:support@sayitai.tech">support@sayitai.tech</a></p>
    </Legal>
  );
}