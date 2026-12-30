const apartmentNumbers = [
  401, 402, 403, 404, 405, 406,
  501, 502, 503, 504, 505, 506,
  601, 602, 603, 604, 605, 606,
  701, 702, 703,
];

export default [
  ...apartmentNumbers.map((number) => ({

    code: `APT-${number}`,
    name: `Apartment ${number}`,
    zone: "apartment",
    floor: String(number)[0],
    active: true,
  })),
  {

    code: "RST-01",
    name: "Rooftop Restaurant",
    zone: "restaurant",
    floor: "Roof",
    active: true,
  },
  {

    code: "POOL-01",
    name: "Swimming Pool",
    zone: "pool",
    floor: "Ground",
    active: true,
  },
  {

    code: "HO-01",
    name: "Head Office",
    zone: "headOffice",
    floor: "Ground",
    active: true,
  },
  {

    code: "LOB-01",
    name: "Lobby Area",
    zone: "lobbyArea",
    floor: "Lobby",
    active: true,
  },
  {

    code: "WASH-01",
    name: "Washroom",
    zone: "washroom",
    floor: "Ground",
    active: true,
  },
];

