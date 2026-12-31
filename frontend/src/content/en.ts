import type { InfoContent } from './types'

export const en: InfoContent = {
  contact: {
    intro: 'Include your order number if you have one, for a faster answer.',
    sections: [
      { title: 'Reply hours', text: ['24 hours a day, 7 days a week'] },
      { title: 'Store address', text: ['Boulevard Tah, Aïn Chock, Casablanca'] },
    ],
  },
  delivery: {
    intro: 'We deliver to the cities listed on this page. The fee is shown in the order form before you confirm.',
    sections: [
      { title: 'Delivery time', text: ['48 hours'] },
      { title: 'Confirmation', text: ['We call the number you gave before sending the order.', 'Number of calls before cancelling: 3 calls over 24 hours. If there is no answer, the order is cancelled.'] },
      { title: 'Payment', text: ['You pay the amount shown on your order, in cash, when you receive it.'] },
      { title: 'Opening the parcel before paying', text: ['No. You pay on delivery, then have 7 days to return the product.'] },
    ],
  },
  returns: {
    intro: 'This page explains how to return a product or report a problem.',
    sections: [
      { title: 'Time limit for returns', text: ['Within 7 days of receiving your order'] },
      { title: 'Accepted condition', text: ['The product must be complete and undamaged, with its box and all its accessories. You may open it to try it.'] },
      { title: 'Return costs', text: ['You pay them if you change your mind. We pay them if the product is faulty or different from your order.'] },
      { title: 'Refund time and method', text: ['By bank transfer, within 7 days of receiving the returned product.'] },
      { title: 'Faulty or wrong product', text: ['Contact us with the order number and a photo of the problem.', 'We exchange the product for free. If it is no longer available, we refund you.'] },
      { title: 'Warranty', text: ['Its length is shown on each product’s page.', 'It covers breakdowns and manufacturing defects. It does not cover breakage, water damage or misuse.'] },
    ],
  },
  privacy: {
    intro: 'We ask for what we need to process your order, and only measure our ads with your agreement.',
    sections: [
      { title: 'Who is responsible for the data', text: ['Nait Riche Youssef, Boulevard Tah, Aïn Chock, Casablanca. supportelectro@gmail.com'] },
      { title: 'Data we ask for', text: ['For an order: name, phone number, city, address and chosen items.', 'For a review: the name you choose, the rating and the comment.', 'We never ask for bank details.'] },
      { title: 'How we use it', text: ['To confirm and deliver your order, and to answer your questions.'] },
      { title: 'Who receives it', text: ['Courier: Nexship', 'Hosting and database: Render (hosting) and Supabase (database). These services may store data outside Morocco.'] },
      { title: 'How long we keep it', text: ['2 years after your last order, unless the law requires longer.'] },
      { title: 'Storage on your device', text: ['Your browser keeps the contents of the cart and, until you close the tab, the summary of your last order. That summary contains no name, phone number or address.', 'If you choose dark or light mode, it also keeps that choice.'] },
      { title: 'Ad measurement', text: ['It only starts if you accept it. Meta and TikTok then receive the addresses of the pages you visit, the products, the amount and the order number, and place cookies on your device.', 'We do not send them your name, phone number, city or address. You can change your mind on this page.'] },
      { title: 'Your rights', text: ['To see, correct or delete your data: Write to supportelectro@gmail.com with your order number.', 'Declaration number with the Moroccan data protection authority, the Commission nationale de contrôle de la protection des données à caractère personnel: [TO FILL]'] },
    ],
  },
  terms: {
    intro: 'These terms apply to orders placed on this site.',
    sections: [
      { title: 'Seller', text: ['Company name: Nait Riche Youssef (Ellectroma)', 'Address: Boulevard Tah, Aïn Chock, Casablanca', 'Trade register number: [TO FILL]', 'Common company identifier: [TO FILL]'] },
      { title: 'Products', text: ['We sell unbranded electronics. An illustration may stand in for the photo until one is available.'] },
      { title: 'Prices', text: ['Prices are in Moroccan dirhams. The delivery fee depends on the city and is shown before you confirm.', 'Taxes: [TO FILL]'] },
      { title: 'Order', text: ['The order is recorded once its number appears. We then call you to confirm it.'] },
      { title: 'Payment', text: ['In cash, on delivery.'] },
      { title: 'Cancellation and returns', text: ['The conditions are on the Returns page.', 'Cancelling before shipping: Free. Tell us by WhatsApp or phone before dispatch, with your order number.'] },
      { title: 'Disputes', text: ['Applicable law and competent court: Moroccan law. In a dispute, contact us first. Without an agreement, the Moroccan courts with jurisdiction under the law decide.'] },
    ],
  },
}
