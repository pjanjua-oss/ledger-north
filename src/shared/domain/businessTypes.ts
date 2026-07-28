export interface BusinessType {
  id: string;
  label: string;
}

export const BUSINESS_TYPES: BusinessType[] = [
  { id: 'general', label: 'General / Other' },
  { id: 'uber_driver', label: 'Uber / Rideshare Driver' },
  { id: 'truck_driver', label: 'Truck Driver' },
  { id: 'restaurant', label: 'Restaurant' },
  { id: 'car_repair_collision', label: 'Car Repair & Collision' },
  { id: 'hvac_technician', label: 'HVAC Technician' },
  { id: 'plumber', label: 'Plumber' },
  { id: 'handyman_construction', label: 'Handyman / Small Construction' },
];

export interface SuggestedCategory {
  name: string;
  accountSubtype: 'Cost of Sales' | 'Operating Expense';
  /** A reasonable starting GIFI mapping — review and adjust per the accountant's own judgment. */
  gifiCode: string;
}

/** Curated expense categories most relevant to each trade — shown first in category pickers and
 * offered as one-click "suggested accounts" to add to the chart of accounts. This is a starting
 * point, not an exhaustive or authoritative list; every account stays visible and usable
 * regardless of business type, and GIFI mappings here are reasonable defaults to review, not
 * guaranteed-correct filings. Categories overlap with the Uber/Truck driver PDF expense-sheet
 * templates so the two features stay consistent. */
export const BUSINESS_TYPE_EXPENSE_CATEGORIES: Record<string, SuggestedCategory[]> = {
  general: [],
  uber_driver: [
    { name: 'Fuel', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Vehicle Insurance', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Vehicle Lease / Loan Interest', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Vehicle Maintenance & Repairs', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Car Washes', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Parking & Tolls', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Phone & Data Plan', accountSubtype: 'Operating Expense', gifiCode: '9270' },
    { name: 'Rideshare Supplies', accountSubtype: 'Operating Expense', gifiCode: '8811' },
  ],
  truck_driver: [
    { name: 'Fuel', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Truck Insurance', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Truck Lease / Loan Payments', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Truck Repairs & Maintenance', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Tires', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Permits & Licences', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { name: 'Tolls & Scales', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Truck Washes', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Lodging', accountSubtype: 'Operating Expense', gifiCode: '9280' },
    { name: 'ELD / Log Device Subscription', accountSubtype: 'Operating Expense', gifiCode: '9282' },
  ],
  restaurant: [
    { name: 'Food & Beverage Costs', accountSubtype: 'Cost of Sales', gifiCode: '8518' },
    { name: 'Kitchen Supplies', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { name: 'Restaurant Equipment', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { name: 'Smallwares', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { name: 'Menu & Signage', accountSubtype: 'Operating Expense', gifiCode: '8620' },
    { name: 'POS & Delivery App Fees', accountSubtype: 'Operating Expense', gifiCode: '8690' },
    { name: 'Staff Meals', accountSubtype: 'Operating Expense', gifiCode: '8871' },
    { name: 'Liquor Licence Fees', accountSubtype: 'Operating Expense', gifiCode: '9282' },
  ],
  car_repair_collision: [
    { name: 'Auto Parts', accountSubtype: 'Cost of Sales', gifiCode: '8518' },
    { name: 'Shop Supplies', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { name: 'Paint & Materials', accountSubtype: 'Cost of Sales', gifiCode: '8518' },
    { name: 'Equipment Repairs', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { name: 'Tool Purchases', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { name: 'Waste Disposal', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { name: 'Shop Rent', accountSubtype: 'Operating Expense', gifiCode: '9060' },
    { name: 'Towing Fees', accountSubtype: 'Operating Expense', gifiCode: '9282' },
  ],
  hvac_technician: [
    { name: 'Refrigerant & Materials', accountSubtype: 'Cost of Sales', gifiCode: '8518' },
    { name: 'Tools & Equipment', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { name: 'Vehicle Fuel', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Vehicle Maintenance', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Permits & Inspection Fees', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { name: 'Uniforms & Safety Gear', accountSubtype: 'Operating Expense', gifiCode: '8811' },
  ],
  plumber: [
    { name: 'Pipes & Fittings', accountSubtype: 'Cost of Sales', gifiCode: '8518' },
    { name: 'Tools & Equipment', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { name: 'Vehicle Fuel', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Vehicle Maintenance', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Permits & Inspection Fees', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { name: 'Uniforms & Safety Gear', accountSubtype: 'Operating Expense', gifiCode: '8811' },
  ],
  handyman_construction: [
    { name: 'Lumber & Materials', accountSubtype: 'Cost of Sales', gifiCode: '8518' },
    { name: 'Subcontractor Labour', accountSubtype: 'Operating Expense', gifiCode: '9220' },
    { name: 'Tools & Equipment', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { name: 'Vehicle Fuel', accountSubtype: 'Operating Expense', gifiCode: '8910' },
    { name: 'Equipment Rental', accountSubtype: 'Operating Expense', gifiCode: '8811' },
    { name: 'Permits & Inspection Fees', accountSubtype: 'Operating Expense', gifiCode: '9282' },
    { name: 'Waste Disposal', accountSubtype: 'Operating Expense', gifiCode: '9282' },
  ],
};

export function businessTypeLabel(id: string | null): string | null {
  return BUSINESS_TYPES.find((t) => t.id === id)?.label ?? null;
}
