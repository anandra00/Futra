import { Injectable } from '@nestjs/common';

export interface StockInfo {
  ticker: string;
  name: string;
  category: string;
  sector: string;
}

@Injectable()
export class StocksService {
  private readonly stocks: StockInfo[] = [
    // PERBANKAN (BANKS)
    {
      ticker: 'BBCA.JK',
      name: 'Bank Central Asia Tbk.',
      category: 'Bank',
      sector: 'Finance',
    },
    {
      ticker: 'BBRI.JK',
      name: 'Bank Rakyat Indonesia Tbk.',
      category: 'Bank',
      sector: 'Finance',
    },
    {
      ticker: 'BMRI.JK',
      name: 'Bank Mandiri (Persero) Tbk.',
      category: 'Bank',
      sector: 'Finance',
    },
    {
      ticker: 'BBNI.JK',
      name: 'Bank Negara Indonesia Tbk.',
      category: 'Bank',
      sector: 'Finance',
    },
    {
      ticker: 'BRIS.JK',
      name: 'Bank Syariah Indonesia Tbk.',
      category: 'Bank',
      sector: 'Finance',
    },
    {
      ticker: 'BBTN.JK',
      name: 'Bank Tabungan Negara Tbk.',
      category: 'Bank',
      sector: 'Finance',
    },
    {
      ticker: 'ARTO.JK',
      name: 'Bank Jago Tbk.',
      category: 'Bank',
      sector: 'Finance',
    },

    // TEKNOLOGI (TECH)
    {
      ticker: 'GOTO.JK',
      name: 'GoTo Gojek Tokopedia Tbk.',
      category: 'Teknologi',
      sector: 'Technology',
    },
    {
      ticker: 'BUKA.JK',
      name: 'Bukalapak.com Tbk.',
      category: 'Teknologi',
      sector: 'Technology',
    },
    {
      ticker: 'BELI.JK',
      name: 'Global Digital Niaga Tbk. (Blibli)',
      category: 'Teknologi',
      sector: 'Technology',
    },
    {
      ticker: 'MTDL.JK',
      name: 'Metrodata Electronics Tbk.',
      category: 'Teknologi',
      sector: 'Technology',
    },
    {
      ticker: 'WIRG.JK',
      name: 'WIR Asia Tbk.',
      category: 'Teknologi',
      sector: 'Technology',
    },

    // TAMBANG & ENERGI (MINING & ENERGY)
    {
      ticker: 'ADRO.JK',
      name: 'Adaro Energy Indonesia Tbk.',
      category: 'Tambang',
      sector: 'Energy',
    },
    {
      ticker: 'ITMG.JK',
      name: 'Indo Tambangraya Megah Tbk.',
      category: 'Tambang',
      sector: 'Energy',
    },
    {
      ticker: 'PTBA.JK',
      name: 'Bukit Asam Tbk.',
      category: 'Tambang',
      sector: 'Energy',
    },
    {
      ticker: 'ANTM.JK',
      name: 'Aneka Tambang Tbk.',
      category: 'Tambang',
      sector: 'Basic Materials',
    },
    {
      ticker: 'TINS.JK',
      name: 'Timah Tbk.',
      category: 'Tambang',
      sector: 'Basic Materials',
    },
    {
      ticker: 'INCO.JK',
      name: 'Vale Indonesia Tbk.',
      category: 'Tambang',
      sector: 'Basic Materials',
    },
    {
      ticker: 'MBMA.JK',
      name: 'Merdeka Battery Materials Tbk.',
      category: 'Tambang',
      sector: 'Basic Materials',
    },
    {
      ticker: 'MDKA.JK',
      name: 'Merdeka Copper Gold Tbk.',
      category: 'Tambang',
      sector: 'Basic Materials',
    },
    {
      ticker: 'HRUM.JK',
      name: 'Harum Energy Tbk.',
      category: 'Tambang',
      sector: 'Energy',
    },
    {
      ticker: 'PGAS.JK',
      name: 'Perusahaan Gas Negara Tbk.',
      category: 'Tambang',
      sector: 'Energy',
    },
    {
      ticker: 'MEDC.JK',
      name: 'Medco Energi Internasional Tbk.',
      category: 'Tambang',
      sector: 'Energy',
    },

    // KESEHATAN (HEALTH)
    {
      ticker: 'KLBF.JK',
      name: 'Kalbe Farma Tbk.',
      category: 'Kesehatan',
      sector: 'Healthcare',
    },
    {
      ticker: 'MIKA.JK',
      name: 'Mitra Keluarga Karyasehat Tbk.',
      category: 'Kesehatan',
      sector: 'Healthcare',
    },
    {
      ticker: 'HEAL.JK',
      name: 'Medikaloka Hermina Tbk.',
      category: 'Kesehatan',
      sector: 'Healthcare',
    },
    {
      ticker: 'SILO.JK',
      name: 'Siloam International Hospitals Tbk.',
      category: 'Kesehatan',
      sector: 'Healthcare',
    },
    {
      ticker: 'PEHA.JK',
      name: 'Phapros Tbk.',
      category: 'Kesehatan',
      sector: 'Healthcare',
    },
    {
      ticker: 'PRDA.JK',
      name: 'Prodia Widyahusada Tbk.',
      category: 'Kesehatan',
      sector: 'Healthcare',
    },

    // INFRASTRUKTUR & TELEKOMUNIKASI
    {
      ticker: 'TLKM.JK',
      name: 'Telkom Indonesia Tbk.',
      category: 'Telco',
      sector: 'Infrastructure',
    },
    {
      ticker: 'ISAT.JK',
      name: 'Indosat Ooredoo Hutchison Tbk.',
      category: 'Telco',
      sector: 'Infrastructure',
    },
    {
      ticker: 'EXCL.JK',
      name: 'XL Axiata Tbk.',
      category: 'Telco',
      sector: 'Infrastructure',
    },
    {
      ticker: 'JSMR.JK',
      name: 'Jasa Marga (Persero) Tbk.',
      category: 'Infrastruktur',
      sector: 'Infrastructure',
    },

    // CONSUMER GOODS
    {
      ticker: 'UNVR.JK',
      name: 'Unilever Indonesia Tbk.',
      category: 'Konsumsi',
      sector: 'Consumer Non-Cyclicals',
    },
    {
      ticker: 'ICBP.JK',
      name: 'Indofood CBP Sukses Makmur Tbk.',
      category: 'Konsumsi',
      sector: 'Consumer Non-Cyclicals',
    },
    {
      ticker: 'INDF.JK',
      name: 'Indofood Sukses Makmur Tbk.',
      category: 'Konsumsi',
      sector: 'Consumer Non-Cyclicals',
    },
    {
      ticker: 'MYOR.JK',
      name: 'Mayora Indah Tbk.',
      category: 'Konsumsi',
      sector: 'Consumer Non-Cyclicals',
    },
    {
      ticker: 'AMRT.JK',
      name: 'Sumber Alfaria Trijaya Tbk. (Alfamart)',
      category: 'Konsumsi',
      sector: 'Consumer Cyclicals',
    },
  ];

  findAll() {
    return this.stocks;
  }

  search(query: string) {
    const q = query.toUpperCase();
    return this.stocks.filter(
      (s) => s.ticker.includes(q) || s.name.toUpperCase().includes(q),
    );
  }

  findByCategory(category: string) {
    return this.stocks.filter(
      (s) => s.category.toLowerCase() === category.toLowerCase(),
    );
  }

  findOne(ticker: string) {
    let cleanTicker = ticker.toUpperCase();
    if (!cleanTicker.endsWith('.JK') && cleanTicker.length <= 4) {
      cleanTicker += '.JK';
    }
    return this.stocks.find((s) => s.ticker === cleanTicker);
  }
}
