# AccountProfile

The profile page of an account: the name, and the address with the way to change it. The block draws what it is given and calls a handler for every change.

## When to use

- The profile tab of account settings, beside `AccountSecurity`.
- Not for a public profile other people see: use `ProfileCard`.
- Not for picking one of a set of avatars: use `AvatarPicker`, and pass the result as `photo`.

## Usage

```js
const { AccountProfile } = window.Iris

h(AccountProfile, {
  name: account.name,
  email: account.email,
  photo: account.photo,
  emailVerified: account.emailVerified,
  onSave: (name) => api.rename(name).then(reload), // throw an Error to show its message
  onChangePhoto: (file) => api.uploadPhoto(file).then(reload),
  onRemovePhoto: () => api.removePhoto().then(reload),
  onChangeEmail: (email) => api.requestEmailChange(email),
})
```

## Props

| Prop                     | Type                            | Description                                                                                                |
| ------------------------ | ------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `name`, `email`, `photo` | `string`                        | The account. Without a photo the avatar shows initials.                                                    |
| `emailVerified`          | `boolean`                       | Shows a Verified or Not verified badge beside the address. Leave it out when you do not confirm addresses. |
| `onChangePhoto`          | `(file: File) => Promise<void>` | Store a new photo from the file chosen. Shows "Change photo".                                              |
| `onRemovePhoto`          | `() => Promise<void>`           | Go back to initials. Shows "Remove photo" while there is one.                                              |
| `maxPhotoSize`           | `number` (`5`)                  | The largest photo accepted, in megabytes.                                                                  |
| `onSave`                 | `(name) => Promise<void>`       | Store a new name. Without it the name is only shown.                                                       |
| `onChangeEmail`          | `(email) => Promise<void>`      | Start changing the address by sending a confirmation. Shows "Change email".                                |
| `labels`                 | `Partial<AccountProfileLabels>` | Every word the block draws or announces.                                                                   |

## Notes

- The block keeps no account data. After `onSave` or `onChangePhoto` resolves, pass it the new `name` or `photo`.
- A photo has to be a JPEG, PNG or WebP under `maxPhotoSize`; anything else is refused before `onChangePhoto` is called. The block does not crop or resize: do that where you store it.
- Changing the address is a request: the block keeps showing the old one and says where the confirmation went. Pass the new `email` once it is confirmed.
- Save does nothing until the name differs from the stored one.
- Handlers follow `@/lib/auth-flow`: an `Error` a handler throws shows at the foot of its section.
