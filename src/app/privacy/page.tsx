import {ServiceInformation} from '@/components/service-information';

export const metadata = {title:'Privacy — Dear Tomorrow'};

export default function PrivacyPage() {
  return <ServiceInformation title="Privacy">
    <section id="storage-and-backups">
      <h2>Where your keepsakes live</h2>
      <p>Guest letters, books, Memory Trees and journeys are kept in this browser profile. Clearing browser data or changing browsers can make them unavailable. If you copy a guest item to My Space, the cloud copy and the original in your browser are separate.</p>
      <p>My Space stores your account details and cloud documents. Photos and recordings you attach can be stored as separate private files linked to those documents. Supabase provides account sign-in, the database and private file storage. The hosted preview uses Vercel to run the website. Choosing Google or Apple sign-in, where offered, involves that provider in the sign-in process.</p>
      <p>For a separate copy, choose Export letter in the letter options, Export backup in the book options, Export tree under Tree options, or Export journey in the journey overview. You can export your account keepsakes from Settings.</p>
    </section>
    <section>
      <h2>Account ownership and partner access</h2>
      <p>Your account owns the items you save in My Space. Connecting with a partner does not share your library. You choose individual items to share. Revoking the grant or disconnecting ends future access through Dear Tomorrow. It cannot retrieve a copy someone already saved.</p>
    </section>
    <section>
      <h2>Adventure Book gifts</h2>
      <p>Creating a gift link uploads a separate copy of the wrapped book and its included media to Supabase. Anyone with the link and any password you set can open and save that copy without an account. A gift password controls access to the link. It does not encrypt the book.</p>
      <p>Editing or deleting your original book leaves its links active. Turn off a link under My active links in the gift studio or Manage my gift links in the gift reader. Expiry and revocation block future visits. A downloaded gift file has no expiry or password, and anyone with the file can read it.</p>
    </section>
    <section>
      <h2>Exporting and recovering keepsakes</h2>
      <p>Keep downloaded copies somewhere private. An export can contain your words, pictures and recordings. It does not recreate your account or partner connection, and it does not include changes that never reached the cloud. Password recovery restores access to an account when it succeeds.</p>
    </section>
    <section>
      <h2>Removing content or closing your account</h2>
      <p>Removing an attachment or deleting a cloud item removes it from the workspace after the change is saved. Some uploaded files can remain in storage after a failed save or removal. The storage and backup retention periods are still being verified for release.</p>
      <p>Password accounts can request deletion from Settings. This closes access and starts cleanup of owned cloud files and account records. If cleanup is interrupted, Settings asks you to confirm it again. Accounts created only through a sign-in provider may be unable to use the current password confirmation. Guest copies, exports and copies already kept by a partner are outside this process.</p>
    </section>
    <section>
      <h2>Managing your information</h2>
      <p>Use Settings to update your profile, manage partner access, and export your cloud keepsakes. The operator’s contact details and process for privacy and support requests are awaiting confirmation.</p>
    </section>
  </ServiceInformation>;
}
