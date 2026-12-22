export type InfoPageName = 'contact' | 'delivery' | 'returns' | 'privacy' | 'terms'

export type InfoContent = Record<
  InfoPageName,
  { intro: string; sections: { title: string; text: string[] }[] }
>
