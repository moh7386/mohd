import { Component, ChangeDetectionStrategy, signal, computed, WritableSignal, Signal } from '@angular/core';
import { CommonModule } from '@angular/common';

// TypeScript declarations for global libraries from CDN
declare var html2canvas: any;
declare var jspdf: { jsPDF: new (options?: any) => any };

interface Item {
  description: string;
  quantity: number;
  price: number;
  total: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule]
})
export class AppComponent {
  // App state signals
  documentType: WritableSignal<'invoice' | 'quote'> = signal('invoice');
  companyName: WritableSignal<string> = signal('اسم شركتك');
  companyLogo: WritableSignal<string | null> = signal(null);
  companySubTitle: WritableSignal<string> = signal('وصف إبداعي لشركتك');
  companyPhone: WritableSignal<string> = signal('+000 1234 5678');
  companyEmail: WritableSignal<string> = signal('yourname@email.com');
  companyWebsite: WritableSignal<string> = signal('yourwebsitename.com');
  companyAddress: WritableSignal<string> = signal('عنوان الشارع هنا، 300');


  clientName: WritableSignal<string> = signal('اسم العميل');
  clientCompany: WritableSignal<string> = signal('اسم شركة العميل');
  clientPhone: WritableSignal<string> = signal('+000 1234 5678');
  clientEmail: WritableSignal<string> = signal('client@email.com');

  docNumber: WritableSignal<string> = signal('060820');
  accountNumber: WritableSignal<string> = signal('280090');
  issueDate: WritableSignal<string> = signal(new Date().toISOString().split('T')[0]);
  dueDate: WritableSignal<string> = signal('');

  items: WritableSignal<Item[]> = signal([
    { description: 'تصميم الرسوم المتحركة', quantity: 5, price: 200, total: 1000 },
    { description: 'تصميم المواقع', quantity: 2, price: 100, total: 200 },
    { description: 'تطوير التطبيقات', quantity: 3, price: 150, total: 450 },
  ]);

  notes: WritableSignal<string> = signal('شكراً لتعاملكم معنا.');
  terms: WritableSignal<string> = signal('سيتم تطبيق شروط وأحكام إضافية. يتوجب الدفع خلال 30 يوماً.');
  taxRate: WritableSignal<number> = signal(15);
  discountRate: WritableSignal<number> = signal(5);
  
  paymentMethod: WritableSignal<string> = signal('حساب بنكي');
  paymentAccountNumber: WritableSignal<string> = signal('0123456789012345');
  paymentSwift: WritableSignal<string> = signal('01234567');
  paymentPaypal: WritableSignal<string> = signal('payment@email.com');

  signerName: WritableSignal<string> = signal('الاسم الكامل');
  signerTitle: WritableSignal<string> = signal('مدير الشركة');
  
  isGenerating: WritableSignal<boolean> = signal(false);

  // Computed signals for calculations
  subtotal: Signal<number> = computed(() => this.items().reduce((acc, item) => acc + item.total, 0));
  taxAmount: Signal<number> = computed(() => this.subtotal() * (this.taxRate() / 100));
  discountAmount: Signal<number> = computed(() => this.subtotal() * (this.discountRate() / 100));
  total: Signal<number> = computed(() => this.subtotal() + this.taxAmount() - this.discountAmount());

  documentTitle: Signal<string> = computed(() => this.documentType() === 'invoice' ? 'فاتورة' : 'عرض سعر');

  addItem(): void {
    this.items.update(currentItems => [...currentItems, { description: '', quantity: 1, price: 0, total: 0 }]);
  }

  removeItem(index: number): void {
    this.items.update(currentItems => currentItems.filter((_, i) => i !== index));
  }

  updateItem(index: number, field: 'description' | 'quantity' | 'price', value: string): void {
    this.items.update(currentItems => {
      const newItems = [...currentItems];
      const itemToUpdate = { ...newItems[index] };

      if (field === 'description') {
        itemToUpdate.description = value;
      } else {
        const numericValue = parseFloat(value) || 0;
        if (field === 'quantity') {
          itemToUpdate.quantity = numericValue;
        } else if (field === 'price') {
          itemToUpdate.price = numericValue;
        }
      }
      itemToUpdate.total = itemToUpdate.quantity * itemToUpdate.price;
      newItems[index] = itemToUpdate;
      return newItems;
    });
  }

  handleLogoUpload(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();
      reader.onload = (e) => {
        this.companyLogo.set(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  async generatePdf(): Promise<void> {
    this.isGenerating.set(true);
    const elementToCapture = document.getElementById('invoice-content');
    if (!elementToCapture) {
        console.error('Invoice content element not found!');
        this.isGenerating.set(false);
        return;
    }
    
    // Give browser a moment to render any pending changes
    await new Promise(resolve => setTimeout(resolve, 50));

    try {
        const canvas = await html2canvas(elementToCapture, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false,
        });

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jspdf.jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'a4'
        });

        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`${this.documentType()}-${this.docNumber()}.pdf`);
    } catch (error) {
        console.error("Error generating PDF:", error);
    } finally {
        this.isGenerating.set(false);
    }
  }
}
