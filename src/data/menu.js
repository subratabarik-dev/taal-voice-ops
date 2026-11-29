export const MENU = [
  { id: 'butter-naan', name: 'Butter Naan', price: 50, category: 'Breads', aliases: ['butter naan', 'butter nan', 'naan'] },
  { id: 'paneer-tikka', name: 'Paneer Tikka', price: 260, category: 'Starters', aliases: ['paneer tikka', 'paneer tikka'] },
  { id: 'dal-makhani', name: 'Dal Makhani', price: 220, category: 'Mains', aliases: ['dal makhani', 'daal makhani'] },
  { id: 'masala-dosa', name: 'Masala Dosa', price: 120, category: 'South Indian', aliases: ['masala dosa', 'masala dosai'] },
  { id: 'filter-coffee', name: 'Filter Coffee', price: 60, category: 'Beverages', aliases: ['filter coffee', 'filter kaapi', 'kaapi'] },
  { id: 'masala-chaas', name: 'Masala Chaas', price: 45, category: 'Beverages', aliases: ['masala chaas', 'masala chhas', 'chaas'] },
  { id: 'chicken-biryani', name: 'Chicken Biryani', price: 280, category: 'Mains', aliases: ['chicken biryani', 'chicken biriyani', 'murgh biryani'] },
  { id: 'gulab-jamun', name: 'Gulab Jamun', price: 80, category: 'Desserts', aliases: ['gulab jamun', 'gulabjamun'] },
]

export const DEMO_COMMANDS = [
  'Table 4 pe do butter naan aur ek paneer tikka bhej do',
  'Table 2 pe ek masala dosa aur do filter coffee add karo',
  'Table 4 ka order ready hai',
  'Table 4 ka bill bana do',
]

export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0)
